# Voltio: plan

**Status (2026-12-24):** the new site is live since 2026-12-24, with everything built before the visitor statistics.
Only the privacy policy's new text about the statistics waits for a deploy. Voltio has approved the statistics and the
text (2026-12-24).

This file holds only what is open. What was found, decided and done before is in its history in git
(`git log -p plan.md`).

## The visitor statistics, in this order

The statistics are made from the visitor log, in the homelab. Until they are switched on, voltioel.se has a log but no
statistics.

- [ ] The policy (`site/src/pages/integritet.astro`) is deployed, with the date of that day
- [ ] The data processing agreement (personuppgiftsbiträdesavtal) between Voltio and Solidev AB is read by someone who
      knows the law, and signed. The draft describes the statistics, and is not in this repo
- [ ] The statistics are switched on for voltioel.se (in the homelab repo), counting from when the new policy went live
      and not from the start of the log

## When the new site has proved itself

- [ ] The copies in the container's `/root` removed, and the section "Deploying the move to Astro" in
      `deploy/README.md`

## Any time

- [ ] Dependabot's alerts for `domutils` and `css-what`: both come with Astro's build tool, reach no visitor, and wait
      for an Astro version with a fix. solidev has the same
