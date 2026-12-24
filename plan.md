# Voltio: plan

**Status (2026-12-24):** the new site is live since 2026-12-24, checked the same day: the pages, the form through
one.com and the count per visitor. Built since then, and waiting for the next deploy: the privacy policy's sentence about
backups, the optional phone number, the border on "Begär offert" and the picture for shared links.

This file holds only what is open. What was found, decided and done before is in its history in git
(`git log -p plan.md`).

## After the deploy

- [ ] When the new site has proved itself: the copies in the container's `/root` removed, and the section "Deploying the
      move to Astro" in `deploy/README.md`

## Any time

- [ ] The visitor statistics forget the shortened IP addresses when the log is deleted (in the homelab repo). Until then
      they keep them, and the privacy policy's "bara sammanräknad statistik" is not quite true
- [ ] The data processing agreement (personuppgiftsbiträdesavtal) between Voltio and Solidev AB: drafted. It waits for
      the statistics, which it describes, then to be read by someone who knows the law, and signed
- [ ] Dependabot's alerts for `domutils` and `css-what`: both come with Astro's build tool, reach no visitor, and wait
      for an Astro version with a fix. solidev has the same
