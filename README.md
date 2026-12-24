# tanukio-privacy

Website of the Tanukio app, served at https://tanukio.app (Cloudflare Pages, production branch `main`).

- `/` and `/<lang>/` – landing page, built by `python _i18n/build.py` from `_i18n/template.html` and `_i18n/strings/`
- `/privacy/` – privacy policy, `/delete-data/` – data deletion
- `/app/…` – old GitHub Pages addresses, redirect to tanukio.app with utm_* kept
- `functions/api/` – anonymous visit counter (D1 binding `STATS`), totals at `/api/stats`, readable page at `/stats/` (Slovak, noindex)
