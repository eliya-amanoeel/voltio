// Tests of the contact form service: what it sends, what it refuses and what it answers. Each test starts the service
// on its own, with a stand-in for one.com that keeps the mails instead of sending them, and with the container's Caddy,
// which passes on the visitor's address, played by the test.

using System.Collections.Concurrent;
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace Voltio.Form.Tests;

public sealed class FormTests : IDisposable
{
    readonly KeptMails mails = new();
    readonly KeptLogs logs = new();
    readonly List<IDisposable> started = [];

    public void Dispose() => started.ForEach(s => s.Dispose());

    /// <summary>The service, with the stand-in for one.com unless the test needs the real one.</summary>
    HttpClient Service(bool standIn = true, params (string Key, string Value)[] settings)
    {
        var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
        {
            host.UseSetting("Smtp:Password", "only-for-the-tests");
            foreach (var (key, value) in settings) host.UseSetting(key, value);
            host.ConfigureLogging(logging => logging.AddProvider(logs));
            host.ConfigureTestServices(services =>
            {
                services.AddSingleton<IStartupFilter, CaddyOnThisMachine>();
                if (standIn) services.AddSingleton<IMailer>(mails);
            });
        });
        started.Add(factory);
        return factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
    }

    static Dictionary<string, string> Visitor() => new()
    {
        ["website"] = "",
        ["firstName"] = "Anna",
        ["lastName"] = "Öberg",
        ["email"] = "anna@example.com",
        ["phone"] = "070-123 45 67",
        ["message"] = "Hej!\r\n\r\nVi behöver en laddbox.",
    };

    static Dictionary<string, string> With(Dictionary<string, string> fields, string key, string value)
    {
        fields[key] = value;
        return fields;
    }

    /// <summary>Posts the form as the page's script does (asking for JSON) or as a browser does without it.</summary>
    static Task<HttpResponseMessage> Post(HttpClient client, Dictionary<string, string> fields, bool json = true,
        string visitor = "203.0.113.5")
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/send.ashx") { Content = new FormUrlEncodedContent(fields) };
        if (json) request.Headers.Accept.ParseAdd("application/json");
        request.Headers.Add("X-Forwarded-For", visitor);
        return client.SendAsync(request);
    }

    static async Task AnswersJson(HttpResponseMessage response, HttpStatusCode status, bool ok)
    {
        Assert.Equal(status, response.StatusCode);
        Assert.Equal(ok ? """{"ok":true}""" : """{"ok":false}""", await response.Content.ReadAsStringAsync());
    }

    static void LeadsTo(HttpResponseMessage response, string page)
    {
        Assert.Equal(HttpStatusCode.Redirect, response.StatusCode);
        Assert.Equal(page, response.Headers.Location?.OriginalString);
    }

    [Fact]
    public async Task Sends_the_message_to_info_with_the_visitor_as_the_reply_address()
    {
        await AnswersJson(await Post(Service(), Visitor()), HttpStatusCode.OK, ok: true);

        var mail = Assert.Single(mails.Sent);
        Assert.Equal("\"Voltio EL AB\" <info@voltioel.se>", mail.From.ToString());
        Assert.Equal("info@voltioel.se", mail.To.Mailboxes.Single().Address);
        Assert.Equal("\"Anna Öberg\" <anna@example.com>", mail.ReplyTo.ToString());
        Assert.Equal("Ny kontakt från Anna Öberg via voltioel.se", mail.Subject);
        Assert.Equal(
            "Namn:     Anna Öberg\nE-post:   anna@example.com\nTelefon:  070-123 45 67\n" +
            "\nMeddelande:\nHej!\n\nVi behöver en laddbox.",
            mail.TextBody);
    }

    [Fact]
    public async Task A_line_break_in_a_name_adds_nothing_to_the_mails_headers()
    {
        await Post(Service(), With(Visitor(), "lastName", "Öberg\r\nBcc: other@example.com"));
        var mail = Assert.Single(mails.Sent);
        Assert.Empty(mail.Bcc);
        Assert.Equal("Ny kontakt från Anna ÖbergBcc: other@example.com via voltioel.se", mail.Subject);
    }

    [Fact]
    public async Task A_plain_post_leads_to_the_thank_you_page()
    {
        LeadsTo(await Post(Service(), Visitor(), json: false), "/tack");
        Assert.Single(mails.Sent);
    }

    [Fact]
    public async Task A_refused_plain_post_leads_to_the_failure_message()
    {
        LeadsTo(await Post(Service(), With(Visitor(), "email", "anna"), json: false), "/kontakt#inte-skickat");
        Assert.Empty(mails.Sent);
    }

    [Theory]
    [InlineData("firstName", "")]
    [InlineData("lastName", "")]
    [InlineData("email", "")]
    [InlineData("message", "  ")]
    [InlineData("email", "anna")]
    [InlineData("email", "anna@gmail")]
    [InlineData("phone", "ring mig")]
    [InlineData("phone", "07020")]
    [InlineData("phone", "0702068908123456")]
    public async Task Refuses_what_is_missing_or_wrong(string field, string value)
    {
        await AnswersJson(await Post(Service(), With(Visitor(), field, value)), HttpStatusCode.BadRequest, ok: false);
        Assert.Empty(mails.Sent);
    }

    [Theory]
    [InlineData("")]
    [InlineData("073-913 36 13")]
    [InlineData("+46 (0)73 913 36 13")]
    [InlineData("08.123.45.67")]
    public async Task Takes_a_phone_number_written_the_usual_ways_or_none(string phone)
    {
        await AnswersJson(await Post(Service(), With(Visitor(), "phone", phone)), HttpStatusCode.OK, ok: true);
        Assert.Single(mails.Sent);
    }

    [Fact]
    public async Task Refuses_a_name_over_200_characters_rather_than_cutting_it()
    {
        var client = Service();
        await AnswersJson(await Post(client, With(Visitor(), "firstName", new string('a', 200))), HttpStatusCode.OK, ok: true);
        await AnswersJson(await Post(client, With(Visitor(), "firstName", new string('a', 201))), HttpStatusCode.BadRequest, ok: false);
        Assert.Single(mails.Sent);
    }

    [Fact]
    public async Task Takes_10_000_characters_and_refuses_more_rather_than_cutting()
    {
        var client = Service();
        await AnswersJson(await Post(client, With(Visitor(), "message", new string('a', 10_000))), HttpStatusCode.OK, ok: true);
        await AnswersJson(await Post(client, With(Visitor(), "message", new string('a', 10_001))), HttpStatusCode.BadRequest, ok: false);
        Assert.Equal(new string('a', 10_000), Assert.Single(mails.Sent).TextBody!.Split("Meddelande:\n")[1]);
    }

    [Fact]
    public async Task The_spam_trap_answers_as_if_sent_and_sends_nothing()
    {
        var client = Service();
        var spam = With(Visitor(), "website", "https://example.com");
        await AnswersJson(await Post(client, spam), HttpStatusCode.OK, ok: true);
        LeadsTo(await Post(client, spam, json: false), "/tack");
        Assert.Empty(mails.Sent);
    }

    [Fact]
    public async Task Takes_five_messages_an_hour_from_one_visitor_and_tells_the_sixth_it_was_not_sent()
    {
        var client = Service();
        for (var i = 0; i < 5; i++) await AnswersJson(await Post(client, Visitor()), HttpStatusCode.OK, ok: true);
        await AnswersJson(await Post(client, Visitor()), HttpStatusCode.TooManyRequests, ok: false);
        LeadsTo(await Post(client, Visitor(), json: false), "/kontakt#inte-skickat");
        Assert.Equal(5, mails.Sent.Count);
        await AnswersJson(await Post(client, Visitor(), visitor: "203.0.113.6"), HttpStatusCode.OK, ok: true);
    }

    [Fact]
    public async Task Believes_only_the_last_address_Caddy_names()
    {
        // A visitor can write addresses of their own in front of the real one; Caddy adds the real one last.
        var client = Service();
        for (var i = 1; i <= 5; i++) await Post(client, Visitor(), visitor: $"198.51.100.{i}, 203.0.113.5");
        await AnswersJson(await Post(client, Visitor(), visitor: "198.51.100.9, 203.0.113.5"),
            HttpStatusCode.TooManyRequests, ok: false);
    }

    [Fact]
    public async Task Refuses_a_request_over_128_KB()
    {
        // In a field the service does not know, so that only the size can be the reason.
        var large = With(Visitor(), "other", new string('a', 128 * 1024));
        await AnswersJson(await Post(Service(), large), HttpStatusCode.BadRequest, ok: false);
        Assert.Empty(mails.Sent);
    }

    [Fact]
    public async Task Refuses_what_is_not_a_form()
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/send.ashx") { Content = new StringContent("hej") };
        request.Headers.Accept.ParseAdd("application/json");
        await AnswersJson(await Service().SendAsync(request), HttpStatusCode.BadRequest, ok: false);
    }

    [Fact]
    public async Task Tells_the_visitor_when_one_com_does_not_take_the_mail()
    {
        mails.Failure = new IOException("one.com said no");
        var client = Service();
        await AnswersJson(await Post(client, Visitor()), HttpStatusCode.BadGateway, ok: false);
        LeadsTo(await Post(client, Visitor(), json: false), "/kontakt#inte-skickat");
    }

    [Fact]
    public async Task Gives_up_on_one_com_in_time_so_that_the_page_hears_back_within_its_20_seconds()
    {
        // A mail server that takes the connection and never says a word. The real sender is used, with 1 second.
        using var silent = new TcpListener(IPAddress.Loopback, 0);
        silent.Start();
        var port = ((IPEndPoint)silent.LocalEndpoint).Port;
        var client = Service(standIn: false, ("Smtp:Host", "127.0.0.1"), ("Smtp:Port", port.ToString()),
            ("Smtp:TimeoutSeconds", "1"));

        var clock = Stopwatch.StartNew();
        await AnswersJson(await Post(client, Visitor()), HttpStatusCode.BadGateway, ok: false);
        Assert.InRange(clock.Elapsed, TimeSpan.Zero, TimeSpan.FromSeconds(5));
    }

    [Fact]
    public async Task Keeps_no_personal_details_in_its_log()
    {
        mails.Failure = new IOException("one.com said no");
        var client = Service();
        await Post(client, Visitor());
        await Post(client, With(Visitor(), "email", "anna"));
        await Post(client, With(Visitor(), "website", "https://example.com"));
        for (var i = 0; i < 5; i++) await Post(client, Visitor());

        Assert.NotEmpty(logs.Lines);
        foreach (var detail in new[] { "Anna", "Öberg", "anna@example.com", "070-123", "laddbox", "203.0.113.5" })
            Assert.DoesNotContain(logs.Lines, line => line.Contains(detail));
    }

    [Fact]
    public async Task Any_other_way_of_asking_leads_to_the_contact_page()
    {
        LeadsTo(await Service().GetAsync("/send.ashx"), "/kontakt");
    }

    /// <summary>The stand-in for one.com: keeps what would be sent, or fails as told.</summary>
    sealed class KeptMails : IMailer
    {
        public ConcurrentQueue<MimeMessage> Queue { get; } = new();
        public List<MimeMessage> Sent => [.. Queue];
        public Exception? Failure { get; set; }

        public Task SendAsync(MimeMessage mail)
        {
            if (Failure is not null) throw Failure;
            Queue.Enqueue(mail);
            return Task.CompletedTask;
        }
    }

    /// <summary>Everything the service logs, exceptions included, as text.</summary>
    sealed class KeptLogs : ILoggerProvider, ILogger
    {
        public ConcurrentQueue<string> Lines { get; } = new();
        public ILogger CreateLogger(string category) => this;
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
        public bool IsEnabled(LogLevel level) => true;
        public void Log<TState>(LogLevel level, EventId id, TState state, Exception? ex, Func<TState, Exception?, string> format) =>
            Lines.Enqueue($"{format(state, ex)} {ex}");
        public void Dispose() { }
    }

    /// <summary>Plays the container's Caddy: every request comes from this machine and names the visitor's address.</summary>
    sealed class CaddyOnThisMachine : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
        {
            app.Use((ctx, then) =>
            {
                ctx.Connection.RemoteIpAddress = IPAddress.Loopback;
                return then(ctx);
            });
            next(app);
        };
    }
}
