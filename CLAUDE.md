# Working in this repo

This repo holds voltioel.se, the website of Voltio EL AB, and its contact form service. The owner of the repo, Eliya,
makes the decisions. Read `README.md` first: it is the map of the repo. `plan.md` has the open work.

## Propose first, build after a go

- Naming something to work on is not a go. Look at what exists, present the findings and a proposal, and build only
  after Eliya says so.
- Build what was agreed, nothing more. Suggest extras; do not add them.
- Bring open choices as questions, with a recommendation. Do not decide anything that changes the text, the look, the
  structure or the scope.
- Tick off `plan.md` in the same change as the work, and keep its status line current.

## Consistency

- Two similar problems are never solved in two different ways. solidev.se (the solidev repo) is the same sort of site
  with the same sort of form service: look there first, and follow its solution unless there is a reason not to.
- `deploy/voltio-form.service` has the same protections as solidev's unit. A change to one is made in both.
- Never patch around a problem. Find the cause and fix it at its source. If that is too big for now, stop and say so.
- Keep `README.md` and `deploy/README.md` true whenever something they describe changes.

## Housekeeping

When Eliya says "housekeeping", go through at least this, for the whole repo and not only the latest change. Fix what
is found, run the tests again and report:

- **The code matches the docs:** what is built is what was agreed in `plan.md`, `README.md` and `deploy/README.md`.
- **The docs are true:** all docs are consistent, in sync with each other, and tell the truth about how things are now.
- **Existing patterns are followed:** what was built uses the patterns already in the repo. Nothing is reinvented.
- **No leftovers:** nothing unused, temporary or no longer needed is left behind.

## Text

- The site is in Swedish. Voltio speaks as "vi", warm and plain.
- Never invent claims, numbers, customer quotes or promises: they are Voltio's to make. If text is missing, ask.
- The privacy policy (`site/src/pages/integritet.astro`) describes what the site really does. Whatever changes what is
  collected, logged, sent or loaded from elsewhere changes the policy too, with its date.

## Quality

- Meet WCAG 2.2 AA: contrast, keyboard use, alt text, and works well on mobile.
- Check pages in a headless browser, desktop and mobile, before calling them done. Run `npm test` in `site/` after a
  change to the site or the `Caddyfile`, and `dotnet test form/tests` after a change to the form service.
- Report plainly what was checked and what was not.

## Git and the server

- Commit only when Eliya asks. Push only when Eliya asks. Never rewrite history, force-push or delete branches.
- The repo is public: no passwords, and no addresses inside the homelab.
- Deploys are started by hand, by Eliya. The `Caddyfile` and the systemd unit are copied to the server by hand
  (`deploy/README.md`).
