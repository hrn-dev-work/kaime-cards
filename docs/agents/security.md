# Security

This repository is a static page. `index.html` is opened locally or served as a file. It does not run a backend.

## Data

- Picks stay in the browser (`localStorage` and in-memory state).
- The page sets `connect-src 'none'`. Do not add analytics, remote fonts, or a fetch of the script.
- There is no account and no environment secret. Do not introduce `NEXT_PUBLIC_*` or a `.env` with credentials.
- `kaime.js` is a classic script so the page can be opened from disk. Keep it same-origin. Do not load it from a CDN.

## Content Security Policy

`default-src 'none'`, inline style, same-origin and inline script, images from `data:` and `blob:`. Downloads use a data URL created in the page.

## Repository baseline

Layer A files live in `.github/workflows/secret-audit.yml` and `scripts/`. Do not add Dependabot version-update config unless the owner asks.

Install the local hook once per clone:

```bash
cp scripts/pre-commit-secret-check.sh .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```
