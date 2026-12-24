# Voltio EL AB

The website for [Voltio EL AB](https://voltioel.se), electricians in Södertälje and Stockholm.

## Stack

| Part | Technology |
|---|---|
| Site | Astro 7, static pages |
| Tests | Playwright and axe for the pages, xUnit for the form service |
| Contact form | ASP.NET Core 10 (minimal API) with MailKit |
| Email | SMTP via one.com |
| Hosting | Caddy and systemd in a Linux container on Proxmox |
| Deploy | GitHub Actions: builds on GitHub, deploys through a self-hosted runner |

## Structure

```
src/        The site: pages, layout, components, styles and images; phone, email and hours in content/details.yaml
public/     Files served as they are: favicon and robots.txt
tests/      The page tests
form/       The service that receives the contact form and sends the email, and its tests
deploy/     Caddyfile, systemd unit and server setup notes
.github/    Workflows (tests, build and deploy) and Dependabot's settings
CLAUDE.md   Working rules for Claude in this repo
plan.md     Open work: what voltio can borrow from solidev
```

## Getting started

Requires Node 24 (see `.nvmrc`).

| Command | What it does |
|---|---|
| `npm ci` | Installs the dependencies |
| `npm run dev` | Starts the dev server |
| `npm run build` | Builds for production, to `dist/` |
| `npm run preview` | Previews the production build |
| `npm test` | Builds the site and runs the page tests, after `npx playwright install` the first time |

The form service needs the .NET 10 SDK:

| Command | What it does |
|---|---|
| `dotnet build form/service` | Builds the service |
| `dotnet test form/tests` | Runs its tests |

## Deployment

Deploys are started by hand in GitHub Actions (**Build & Deploy (Proxmox)**). The workflow
runs the tests, builds the site and the form service on GitHub, then copies them to the server.
The SMTP password lives only on the server, never in the repo or on GitHub.
See [`deploy/README.md`](deploy/README.md).

Every pull request and every push to main is tested: the pages in three browsers, at desktop and
phone width, and the form service. Dependabot opens pull requests for new versions once a week. Merging changes
nothing for visitors until the next deploy.

## Contact

- Phone: 073-913 36 13
- Email: [info@voltioel.se](mailto:info@voltioel.se)
- Company reg. no.: 559577-1006

## License

The source code is licensed under [MIT](LICENSE), © 2026 Eliya Amanoeel.

The license does not cover Voltio EL AB's logo, texts and images (in `src/` and `public/`).
They belong to Voltio EL AB and may not be used without permission.
