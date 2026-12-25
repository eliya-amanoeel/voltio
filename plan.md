# Voltio: plan

**Status (2026-12-25):** the new site is live since 2026-12-24, with everything built so far, and nothing waits for a
deploy. The visitor statistics are switched on, counting from when the privacy policy that describes them went live
(2026-12-24 21:09). Voltio has approved them, and the data processing agreement with Solidev AB is signed.

This file holds only what is open. What was found, decided and done before is in its history in git
(`git log -p plan.md`).

## Any time

- [ ] Dependabot's alerts for `domutils` and `css-what`: both come with `svgo`, which Astro's build uses, and reach no
      visitor. They wait for an `svgo` version that takes the fixed ones (svg/svgo#2357). If that is a 4.x, updating the
      lockfile is enough; otherwise it takes a new Astro version too. amaeli and solidev have the same. Until then
      Dependabot's own runs for them can fail under Actions
