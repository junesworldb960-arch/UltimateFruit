# Nexus Orbit 66 — Launch Edition

- Existing 27 apps, routes, identity keys, account storage and supported score sync are preserved.
- New responsive launch portal: coherent covers, collections, game profile dialogs, working daily/surprise picks, daily circuit, personal activity metrics, link sharing and share-preview JPEG.
- Dead Signal: raised ambient floor brightness and reduced darkness; game display boost now offers up to 250%. Christmas: snow density, theme, pause and gift-list progress.
- Optional Cloud library (authenticated) saves only allowlisted launcher metadata and per-game activity. Restoring merges favorites and history, using higher counters rather than adding duplicate records. No notebook content, login credentials or individual game save payloads are uploaded. Cloud copy can be deleted. Revision checks prevent lost updates.
- The additive `nexus_library` table is initialized only on an authenticated library API request, not during sign-in. It is scoped to the authenticated user and needs no new Render environment variables.
- Authentication protocol remains 64-pages for compatibility with existing clients. Static shell cache is 66-nexus-launch.
- Regression tests: `node tests/nexus-launch-backend.test.mjs` (Node 24 recommended). Uses in-memory test DB and simulated Google tokens; it does not connect to production.
