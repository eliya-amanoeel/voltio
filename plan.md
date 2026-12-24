# Voltio: plan

**Status (2026-12-24):** the privacy policy, Dependabot, the safer form service, the move to Astro and the new structure
are built and tested. Voltio has approved the policy's text (2026-12-24). None of it is deployed yet: it all goes live
together.

This file holds only what is open. What was found, decided and done before is in its history in git
(`git log -p plan.md`).

## The deploy

- [ ] The old site's picture addresses are not used anywhere else, such as in an email signature or a Google profile:
      `voltioel.se/LOGO.png` and everything under `/images/` are gone after the deploy
- [ ] The new `Caddyfile` and Build & Deploy, right after each other: `deploy/README.md`, "Deploying the move to Astro",
      with its checks
- [ ] Google Search Console: send in the sitemap again, and ask for `/tjanster` and `/kontakt` to be indexed. The old
      site told Google that the home page was the real address of both
- [ ] When the new site has proved itself: the copies in the container's `/root` removed, and that section of
      `deploy/README.md`

## Any time

- [ ] A data processing agreement (personuppgiftsbiträdesavtal) with Voltio, unless it is Eliya's own company: the form
      and the visitor log run on Eliya's servers
- [ ] Dependabot's alerts for `domutils` and `css-what`: both come with Astro's build tool, reach no visitor, and wait
      for an Astro version with a fix. solidev has the same
- [ ] A preview image for shared links: the picture has to be made and approved first
- [ ] CAA record for voltioel.se at one.com, so that only Let's Encrypt may issue certificates for it, as for solidev.se

## Open decisions

- **Phone number in the form:** the page requires it, the service does not. solidev has it optional in both.
- **"Begär offert" on the home page:** the button was meant to have a blue border, which another rule always hid. It
  looks as it always has. Should it have the border?
