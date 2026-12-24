# Voltio: plan

**Status (2026-12-24):** steps 1 to 3 are built and pushed, the tests pass on GitHub, and Dependabot is on; none of it
is deployed yet. Step 4, the move to Astro, is built on the branch `astro` (pull request #9) and waits for Eliya to look
at it before it goes into main. The findings describe voltio as it was before.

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
- [x] Alerts and security updates switched on in the repo's settings on GitHub
- [x] The 4 vulnerable packages updated
- [ ] MailKit 5 (pull request #8 fails until `Program.cs` sends the way solidev's does), and the `Pkcs` package and its
      line in `dependabot.yml` removed with it

### 3. Form service

- [x] The differences in the table above, with tests, except the phone number (open decision below). The service is
      now in `form/service/` and its tests in `form/tests/`, as in solidev
- [x] The tests run on pull requests and before a deploy
- [ ] The new `Caddyfile` on the container, **before** the deploy (`deploy/README.md`, "Changing the `Caddyfile`
      later"): without it all visitors share the same 5 messages an hour. If the move to Astro goes live at the same
      time, follow "Deploying the move to Astro" there instead
- [ ] Build & Deploy, the checks in `deploy/README.md` step 4, and one real message through the form

### 4. The move to Astro (on the branch `astro`)

The five pages move from React to Astro, as solidev. This solves all of finding 1 except the preview image, and
removes React, the router, Helmet, React Hook Form, Zod and Sonner, so there is less to keep updated.

**How**

- **A move, not a redesign.** The look and the text stay. The only visible changes are the 404 page and
  the ones listed under Accessibility and Form below.
- **On a branch,** so that main can be deployed at any time.
- **The project stays in the root of the repo,** with the same `npm run build` to `dist/`, so Build & Deploy needs no
  new paths.
- **Swedish only,** and the text stays in the pages. solidev's folders of texts per language are not needed here.
- **One home per fact:** phone, email, company number and opening hours in one file, as solidev's `details.yaml`. Each
  icon once: the pages, header and footer drew 36 before, many of them the same.
- **Same addresses,** without a slash at the end (`/tjanster`), since Google knows them. solidev ends its addresses
  with a slash; this is a deliberate difference. An address with a slash is redirected to the one without.
- **JavaScript only where it is needed:** the "Läs mer" popup and the contact form. The phone menu does without.
- **Older iPhones** (iOS 14 to 16.3) keep working, as `astro.config.mjs` sees to.

**Steps**

Pages:

- [x] Screenshots of every page as it is now, desktop and phone, to compare with
- [x] The Astro project, with the layout, header, footer, details and icons
- [x] Home, Tjänster, Om oss and Integritet, each with its own title, description, one canonical link and link preview
      tags
- [x] Kontakt, the same way
- [x] A 404 page, answered with status 404
- [x] The sitemap made by the build, so that no page is forgotten
- [x] The logo in a size that fits: a 357 KB picture, 1600 px wide, was shown 4rem high; now 1 to 5 KB

Form:

- [x] The same messages without the libraries, shown when Skicka is pressed. The page follows the form service's rules
      for email and phone, and a test keeps the two in step, as in solidev
- [x] It works without JavaScript: a sent message leads to a thank-you page (`/tack`, not listed in search engines), and
      one that was not sent to a message on `/kontakt`. Before, both led to `/kontakt` without a word. This
      changed `form/service/` and its tests

Accessibility:

- [x] The popup as a real dialog: closes with Escape, keeps keyboard focus inside and is announced
- [x] The menu button says whether the menu is open
- [x] Contrast, approved by Eliya 2026-12-24. WCAG AA asks for 4.5, or 3 for large text. White on the amber button
      has 2.15 and on the blue button 3.12; the blue words in the headings have 2.74 on the light blue band. Dark text
      on the same amber has 8.26

Tests and server:

- [x] Page tests with Playwright in Chromium, WebKit and Firefox, desktop and phone: accessibility (axe) and the form
- [x] The rest of them: broken links, requests to other domains, cookies, sideways scrolling, titles and canonical links,
      the popup and the menu; and `tests.yml` runs them
- [x] `deploy/Caddyfile`: addresses without a slash, the 404 page, a year's cache for Astro's files (`/_astro/`), and the
      `Content-Security-Policy`, which the page tests load every page under
- [x] `README.md`, `deploy/README.md`, `CLAUDE.md` and `dependabot.yml` (the React group goes) brought in line
- [ ] Dependabot's pull requests #1 to #4 closed once the branch is in main, since they update packages that are gone

Eliya looks at it:

- [ ] Old and new screenshots side by side, and the site in a local preview, before the branch goes into main

**When it is deployed:** the new `Caddyfile` and the new site belong together. The old one with the new site shows the
home page at every other address, and the new one with the old site answers 404 there. So they go in right after each
other, and the order and how to go back are written in `deploy/README.md` first.

### Not placed in a step

- [ ] A preview image for shared links: the picture has to be made and approved first
- [ ] CAA record for voltioel.se at one.com

## Open decisions

- **Deploy steps 1 to 3 before the move?** They are ready on main: the privacy policy, the font and the safer form
  would not have to wait for Astro. The policy's text must be approved first. It has to be done before the branch goes
  into main: after that, a deploy takes the move with it.
- **How long** does Voltio keep enquiries that do not lead to a job? The policy now says 12 months, as solidev's,
  but this is Voltio's own promise to make.
- **Phone number:** the page requires it, the service does not. Left as it was; solidev has it optional in both.
