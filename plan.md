# Voltio: plan

**Status (2026-12-24):** the new site is live since 2026-12-24, with everything built so far. One fix waits for the next
deploy: each build is unpacked in an empty folder, which also takes two old files off the server. The visitor statistics
are switched on, counting from when the privacy policy that describes them went live (2026-12-24 21:09). Voltio has
approved them, and the data processing agreement with Solidev AB is signed.

This file holds only what is open. What was found, decided and done before is in its history in git
(`git log -p plan.md`).

## When the new site has proved itself

- [ ] The copies in the container's `/root` and the runner's old `build` and `site` folders removed, and the section
      "Deploying the move to Astro" in `deploy/README.md`

## Any time

- [ ] Dependabot's alerts for `domutils` and `css-what`: both come with Astro's build tool, reach no visitor, and wait
      for an Astro version with a fix. solidev has the same
