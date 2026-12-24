# Voltio: plan

**Status (2026-12-24):** the privacy policy, Dependabot, the safer form service, the move to Astro and the new structure
are built and tested. None of it is deployed yet: it all goes live together, once Voltio has approved the policy's text.

This file holds only what is open. What was found, decided and done before is in its history in git
(`git log -p plan.md`).

## Before the deploy

- [ ] Voltio has approved the privacy policy's text (`site/src/pages/integritet.astro`). These promises are Voltio's own
      to make:
  - Enquiries that do not lead to a job are deleted within 12 months (solidev's number).
  - Job details are kept as long as the work and any warranty need them.
  - Bookkeeping is kept for at least seven years.

## The deploy

- [ ] The new `Caddyfile` and Build & Deploy, right after each other: `deploy/README.md`, "Deploying the move to Astro",
      with its checks and one real message through the form

## Any time

- [ ] Dependabot's pull requests #7 and #8 closed: they update MailKit, which is done
- [ ] A preview image for shared links: the picture has to be made and approved first
- [ ] CAA record for voltioel.se at one.com, so that only Let's Encrypt may issue certificates for it, as for solidev.se

## Open decisions

- **Phone number in the form:** the page requires it, the service does not. solidev has it optional in both.
