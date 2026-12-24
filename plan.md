# Voltio: plan

**Status (2026-12-24):** Eliya gave the go for steps 1 to 3; step 4 waits. Steps 1 to 3 are built and checked on the
Mac, but not committed, pushed or deployed. The findings describe voltio as it was before.

What voltio can borrow from the solidev repo, found by comparing the two repos and opening the live voltio pages in a
browser on 2026-12-24. The infrastructure is already nearly the same: container pattern, systemd protections, deploy
flow, HSTS and the three basic security headers.

## Findings

### 1. Pages

- solidev sends finished HTML pages. voltio sends an empty page that JavaScript fills in: without JavaScript every
  address is blank and has the home page's title and description.
- With JavaScript, every page has two canonical links and two descriptions: the home page's from `index.html`, and its
  own. On `/tjanster` and `/kontakt` the first canonical link says the real page is the home page, which can hurt
  voltio in Google.
- A link followed from far down a page opens the next page equally far down (found 2026-12-24 in housekeeping, fixed).
- An unknown address answers 200 and leads to the home page. solidev answers 404 with a page of its own.
- There is no preview image (`og:image`) for when a link is shared.

### 2. Privacy

- There is no privacy policy, although the contact form collects name, email, phone number and message. solidev has one.
- The font is loaded from Google (`style.css`, line 1), so every visitor's IP address goes to Google. solidev loads
  nothing from other companies.
- The live pages set no cookies.
- `edge` keeps a visitor log for voltio as for solidev: shortened IP addresses, at most 90 days (homelab,
  `hosts/edge/Caddyfile`). The policy has to mention it.

### 3. Form service

| | solidev | voltio |
|---|---|---|
| Spam trap (hidden field) | yes | no |
| Limit per visitor | 5 messages an hour | none |
| Largest request | 128 KB, in Caddy and in the service | not set (.NET's default, about 30 MB) |
| Time limit for one.com | 15 seconds in all | 15 seconds for each step |
| Time limit in the page | 20 seconds | none |
| Fields that are too long | refused | name, email and phone are cut at 2,000 characters without a word |
| Answer when it fails | 400, 429 or 502 | always 200 |
| Phone number | optional in the page and the service | required in the page, optional in the service |
| Tests | yes | none |

### 4. Tests and Dependabot

- solidev runs its tests on every pull request, every push to main and before every deploy: accessibility, broken
  links, requests to other domains, cookies and the form. voltio has no tests, and builds only when a deploy is started.
- solidev has Dependabot for npm, NuGet and GitHub Actions, once a week, with small updates grouped. voltio has none,
  and its alerts and security updates are switched off on GitHub. This is HL-128 in the homelab backlog.
- MailKit is version 4; solidev has 5, which no longer needs the extra `Pkcs` package voltio has to pin.
- `npm audit` shows 4 vulnerable packages (1 critical, 3 high): vite, react-router, zod and source-map-js.
  All four have fixes. NuGet shows none.

### 5. Server rules

- solidev has a `Content-Security-Policy`, which limits what a page may load. voltio has none.
- solidev.se has a CAA record, so that only Let's Encrypt may issue certificates for it. voltioel.se has none.

### 6. Accessibility

Read from the code, not tested:

- White text on the amber and blue buttons has too little contrast for WCAG AA.
- The "Läs mer" popup on `/tjanster` cannot be closed with Escape, is not announced as a dialog, and does not keep
  keyboard focus inside.
- The menu button does not tell screen readers whether the menu is open.

### 7. Repo

- solidev has a `CLAUDE.md` with the working rules, among them: propose first, build only after a go. voltio has none.
- solidev has a `.gitattributes`, which gives text files the same line endings on every computer. voltio has none.
- solidev keeps facts such as phone and email in one file. In voltio they are repeated in the pages, header, footer and
  `index.html`, and so are the icons.

## Not worth borrowing

Too much for a four-page client site: the brand kit, the archives, the long plan and brief documents, two languages,
and the tests of drawings and animations.

## Steps

### 1. Rules and privacy

- [x] `CLAUDE.md` with the working rules, and `.gitattributes`
- [x] Privacy policy page (`/integritet`), linked from the footer and the contact form
- [ ] Voltio has approved the policy's text, above all the 12 months
- [x] The font served from the site itself

### 2. Dependabot

- [x] `dependabot.yml` after solidev's pattern
- [x] A build check on pull requests (`tests.yml`), only on GitHub's own machines, since the repo is public
- [ ] Alerts and security updates switched on in the repo's settings on GitHub, after the push: before it, GitHub
      would open pull requests for the 4 packages already updated here
- [x] The 4 vulnerable packages updated
- [ ] MailKit 5, and the `Pkcs` package and its line in `dependabot.yml` removed with it

### 3. Form service

- [x] The differences in the table above, with tests, except the phone number (open decision below). The service is
      now in `form/service/` and its tests in `form/tests/`, as in solidev
- [x] The tests run on pull requests and before a deploy
- [ ] The new `Caddyfile` on the container, **before** the deploy (`deploy/README.md`, "Changing the `Caddyfile`
      later"): without it all visitors share the same 5 messages an hour
- [ ] Build & Deploy, the checks in `deploy/README.md` step 4, and one real message through the form

### 4. Pages (waits)

- [ ] The site moved from React to Astro, as solidev. This solves all of finding 1 except the preview image, and
      removes React, the router and the form libraries, so there is less to keep updated
- [ ] A preview image
- [ ] Facts and icons in one place
- [ ] The accessibility findings
- [ ] Page tests: accessibility, broken links, requests to other domains, cookies and the form
- [ ] `Content-Security-Policy` in `deploy/Caddyfile`

### Not placed in a step

- [ ] CAA record for voltioel.se at one.com

## Open decisions

- **Astro:** move at all, or stay with React? The canonical links are a small change and can be fixed before the move.
- **How long** does Voltio keep enquiries that do not lead to a job? The policy now says 12 months, as solidev's,
  but this is Voltio's own promise to make.
- **Phone number:** the page requires it, the service does not. Left as it was; solidev has it optional in both.
