# Data hall redesign

**Status:** approved 2027-01-01. Replaces the synapse dark redesign (2026-07-01).

## Intent
Move the portfolio to the "data hall" design: a simulated 4,096-GPU cluster that
becomes the four-layer stack, a career chart, projects and a contact form.

## Approaches
1. **Port into Hugo layouts (chosen).** Text stays in `hugo.yaml`, so it can be
   edited without touching code, and is readable without JavaScript.
2. Paste the design in as a static page. Quicker, but every text edit means
   changing code.

## Decisions
- The site names the April to September 2025 employer Perplex.
- The photo, About text and hero stats are removed.
- Skills are a list drawn as a cable loom, one fibre per skill (added 2027-01-02).
- The contact form sends through the existing Web3Forms key, with a honeypot.
- Small screens get a menu button; the design had no navigation there.
- Font and images are served from the repo. Analytics, social previews, favicon
  and résumé links are kept.

## Non-goals
Résumé files are not changed. `public/` is rebuilt by the deploy workflow, so the
generated copy in git is not refreshed here.

## Where things are
- Text: `hugo.yaml` (`params`)
- Markup: `layouts/index.html`, `layouts/partials/home/`
- 3D scene and job scheduler: `static/js/scene.js`; page behaviour: `page.js`;
  form: `contact.js`; Sonde map: `sonde.js`
