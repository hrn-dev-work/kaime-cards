# Context

Browser tool. The hosted page is https://hrn-dev-work.github.io/kaime-cards/ once GitHub Pages deploys from the `pages` workflow. Opening `index.html` locally does the same thing. It loads `kaime.js` from the same directory. No server, no account, no environment secrets.

It draws a betting-card PNG. WIN5 is a 5-leg formation: points are the product of the horse counts. A G1 card is one race, with one or more tickets. Each ticket is a bet type (win, place, quinella, wide, exacta, trio, trifecta) and a method (box, nagashi, formation, or explicit lines). Stake defaults to 100 yen per combination. The total is the sum of the tickets. Overlap is reported underneath and is not subtracted.

Horse numbers are 1 through 18. The same number may appear in different WIN5 races. Within one G1 combination, a number is used once.

Icons, lines, and export preferences stay in `localStorage` under `kaime-card-v1`. A failed write still leaves the in-memory session usable. The page must not send the script or the picks anywhere (`connect-src 'none'`).

Human docs: `README.md` (Japanese), `README.en.md`, `docs/ja/`.

Security notes: `docs/agents/security.md`.

Calculation tests: `node --test test/kaime.test.mjs`.
