// Receives the contact form and mails it to info@voltioel.se. Replaced IIS's send.ashx, and keeps its address.
// Runs behind the container's Caddy, which forwards /send.ashx here and tells it the visitor's address.
// SMTP settings come from configuration (Smtp__Password via the systemd EnvironmentFile), never from the repo.
// The pages it leads to and the rules for what it takes are in appsettings.json, where the site's tests check that they
// are pages of the site, and the rules the page itself checks. solidev.se's form service (solidev repo, website/form/)
// works the same way.

using System.Text;
using System.Text.RegularExpressions;
using System.Threading.RateLimiting;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Options;
using MimeKit;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(kestrel => kestrel.Limits.MaxRequestBodySize = Limits.Body);
builder.Services.AddOptions<SmtpOptions>()
    .Bind(builder.Configuration.GetSection("Smtp"))
    .Validate(o => !string.IsNullOrEmpty(o.Password), "Smtp:Password is not set")
    .ValidateOnStart();
builder.Services.AddOptions<Pages>().Bind(builder.Configuration.GetSection("Pages")).ValidateOnStart();
builder.Services.AddOptions<Rules>().Bind(builder.Configuration.GetSection("Rules")).ValidateOnStart();
builder.Services.AddSingleton<IMailer, SmtpMailer>();

// At most Limits.PerVisitor messages per visitor and hour. The visitor is known by the address the container's Caddy
// passes on; only Caddy, on this machine, is believed (ASP.NET's default), and only the last address it names.
builder.Services.AddRateLimiter(limiter =>
{
    limiter.AddPolicy("visitor", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = Limits.PerVisitor, Window = Limits.Window }));
    limiter.OnRejected = async (rejected, _) =>
    {
        var ctx = rejected.HttpContext;
        ctx.RequestServices.GetRequiredService<ILogger<Program>>().LogInformation("Not sent: too many from one visitor");
        await Reply(ctx, Outcome.TooMany).ExecuteAsync(ctx);
    };
});

var app = builder.Build();
app.UseForwardedHeaders(new ForwardedHeadersOptions { ForwardedHeaders = ForwardedHeaders.XForwardedFor });
app.UseRateLimiter();

app.MapPost("/send.ashx", async (HttpContext ctx, IMailer mailer, IOptions<SmtpOptions> smtp, IOptions<Rules> rules,
    ILogger<Program> log) =>
{
    var form = await FormOf(ctx);
    if (form is null)
    {
        log.LogInformation("Not sent: not a form, or larger than {Limit} bytes", Limits.Body);
        return Reply(ctx, Outcome.Refused);
    }

    // The spam trap: people never see this field, so whoever fills it in is answered as if it was sent, and is not.
    if (!string.IsNullOrEmpty(form["website"]))
    {
        log.LogInformation("Not sent: the spam field was filled in");
        return Reply(ctx, Outcome.Sent);
    }

    var firstName = OneLine(form["firstName"]);
    var lastName = OneLine(form["lastName"]);
    var email = OneLine(form["email"]);
    var phone = OneLine(form["phone"]);
    var message = NormalizeMessage(form["message"]);
    var rule = rules.Value;
    var refused =
        new[] { firstName, lastName, email, message }.Any(field => field.Length == 0) ? "a required field is empty" :
        // Refused rather than cut, so that nothing loses its end unnoticed. A line break counts as one character.
        new[] { firstName, lastName, email, phone }.Any(field => field.Length > rule.Field) ? "a field is too long" :
        message.Length > rule.Message ? "the message is too long" :
        !Follows(email, rule.Email) ? "not an email address" :
        // The phone number is optional, but one that is given must be one.
        phone.Length > 0 && !Follows(phone, rule.Phone) ? "not a phone number" :
        null;
    if (refused is not null)
    {
        log.LogInformation("Not sent: {Reason}", refused);
        return Reply(ctx, Outcome.Refused);
    }

    try
    {
        await mailer.SendAsync(Mail(smtp.Value.User, firstName, lastName, email, phone, message));
        log.LogInformation("Sent");
        return Reply(ctx, Outcome.Sent);
    }
    catch (Exception ex)
    {
        // Goes to the journal (journalctl -u voltio-form). What one.com answers names no visitor: the visitor's
        // address is only in the mail's Reply-To.
        log.LogError(ex, "Not sent: sending failed");
        return Reply(ctx, Outcome.Failed);
    }
}).RequireRateLimiting("visitor");

// Any other method → back to the contact page, like send.ashx did. The deploy checks that the service answers this way.
app.MapMethods("/send.ashx", ["GET", "HEAD", "PUT", "DELETE", "PATCH", "OPTIONS"],
    () => Results.Redirect("/kontakt"));

app.Run();

/// <summary>The form, or null when the request is not a form or is larger than Limits.Body.</summary>
static async Task<IFormCollection?> FormOf(HttpContext ctx)
{
    if (!ctx.Request.HasFormContentType || ctx.Request.ContentLength > Limits.Body) return null;
    try { return await ctx.Request.ReadFormAsync(); }
    catch (Exception ex) when (ex is BadHttpRequestException or InvalidDataException or IOException) { return null; }
}

/// <summary>The page's script asks for JSON: {"ok": true} means sent. A plain post is sent on to a page.</summary>
static IResult Reply(HttpContext ctx, Outcome outcome)
{
    var sent = outcome == Outcome.Sent;
    var pages = ctx.RequestServices.GetRequiredService<IOptions<Pages>>().Value;
    if (!ctx.Request.Headers.Accept.ToString().Contains("application/json"))
        return Results.Redirect(sent ? pages.Sent : pages.NotSent);
    var status = outcome switch
    {
        Outcome.Sent => StatusCodes.Status200OK,
        Outcome.Refused => StatusCodes.Status400BadRequest,
        Outcome.TooMany => StatusCodes.Status429TooManyRequests,
        _ => StatusCodes.Status502BadGateway,
    };
    return Results.Json(new { ok = sent }, statusCode: status);
}

static MimeMessage Mail(string mailbox, string firstName, string lastName, string email, string phone, string message)
{
    var mail = new MimeMessage();
    mail.From.Add(new MailboxAddress("Voltio EL AB", mailbox));
    mail.To.Add(new MailboxAddress("", mailbox));
    mail.ReplyTo.Add(new MailboxAddress($"{firstName} {lastName}", email));
    mail.Subject = $"Ny kontakt från {firstName} {lastName} via voltioel.se";
    // Line breaks as \n: MailKit writes them the way mail servers want them when it sends.
    var body = new TextPart("plain");
    body.SetText(Encoding.UTF8,
        $"Namn:     {firstName} {lastName}\n" +
        $"E-post:   {email}\n" +
        $"Telefon:  {(phone.Length > 0 ? phone : "—")}\n" +
        $"\nMeddelande:\n{message}");
    mail.Body = body;
    return mail;
}

/// <summary>A field that goes into a header: without line breaks, so nothing can be added to the mail's headers.</summary>
static string OneLine(string? input) => (input ?? "").Replace("\r", "").Replace("\n", "").Trim();

/// <summary>The message goes into the body only, so its line breaks stay, as \n. Browsers send \r\n.</summary>
static string NormalizeMessage(string? input) => (input ?? "").Trim().ReplaceLineEndings("\n");

/// <summary>Whether the whole value is written as a rule from appsettings.json says. The page's fields carry the same
/// rule as their pattern, which the browser also matches against the whole value.</summary>
static bool Follows(string value, string rule) => Regex.IsMatch(value, $"^(?:{rule})$");

public partial class Program { }

static class Limits
{
    public const int Body = 128 * 1024; // bytes in a whole request, the same as in deploy/Caddyfile
    public const int PerVisitor = 5; // messages
    public static readonly TimeSpan Window = TimeSpan.FromHours(1);
}

enum Outcome { Sent, Refused, TooMany, Failed }

/// <summary>What the service takes, and the page checks before sending (site/src/lib/form-rules.ts).</summary>
public record Rules
{
    public required int Field { get; init; } // characters in a name, email or phone
    public required int Message { get; init; } // characters
    public required string Email { get; init; } // something, @, something, a dot, something
    public required string Phone { get; init; } // 7 to 15 digits; spaces, - ( ) . + between them
}

/// <summary>Where a plain post leads.</summary>
public record Pages
{
    public required string Sent { get; init; }
    public required string NotSent { get; init; }
}

public record SmtpOptions
{
    public required string Host { get; init; }
    public required int Port { get; init; }
    public required string User { get; init; }
    public string Password { get; init; } = "";
    public required int TimeoutSeconds { get; init; } // one.com gets this long in all, within the page's 20 seconds
}

public interface IMailer
{
    Task SendAsync(MimeMessage mail);
}

/// <summary>Sends through one.com, giving up after Smtp:TimeoutSeconds in all.</summary>
class SmtpMailer(IOptions<SmtpOptions> options) : IMailer
{
    public async Task SendAsync(MimeMessage mail)
    {
        var smtp = options.Value;
        var timeout = TimeSpan.FromSeconds(smtp.TimeoutSeconds);
        using var cancel = new CancellationTokenSource(timeout);
        using var client = new SmtpClient { Timeout = (int)timeout.TotalMilliseconds };
        await client.ConnectAsync(smtp.Host, smtp.Port, SecureSocketOptions.StartTls, cancel.Token);
        await client.AuthenticateAsync(smtp.User, smtp.Password, cancel.Token);
        await client.SendAsync(new SendRequest(mail), cancel.Token);
        await client.DisconnectAsync(true, cancel.Token);
    }
}
