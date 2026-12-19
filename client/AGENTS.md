# Client instructions — `client/`

Applies to everything under `client/`. Root rules: `../AGENTS.md` (read its
"Session start" section first). Codebase map: `../docs/codebase-map.md`.

## Stack

- React 19 + Vite + Tailwind CSS v3; routing via `src/config/routesConfig.js`
  (`useRoutes` in `src/App.jsx` with role filtering).
- i18n: every user-facing string needs EN, DE and AR keys in
  `src/i18n/locales/{en,de,ar}.js`.

## Commands (run from `client/`)

- `npm run dev` — Vite dev server
- `npm run build` — production build (includes client-env checks)
- `npm run lint` — eslint over the package
- `npm run i18n:check` — EN/DE/AR parity gate; run after any copy change
- `npm run test:unit` — `node --test tests/*.test.js`
- `npx playwright test` — e2e specs in `e2e/` (desktop + mobile chromium);
  builds are required first because the config serves `npm run preview`

## Layout

- `src/pages/` route-level pages; `src/features/<feature>/` feature modules
  (see `docs/codebase-map.md` for the full list); `src/components/` shared UI
  (ErrorBoundary, RequireAuth, ModalPortal); `src/api/` fetch wrappers;
  `src/contexts/` global providers; `src/config/routesConfig.js` route tree.
- Tests: unit in `tests/*.test.js`, e2e in `e2e/*.spec.js`.

## Rules

- Visual/frontend work: load the `frontend-design` skill first, then
  `site-design` (root `AGENTS.md` → "Frontend work").
- Dashboard feature/action/state/label changes: update the owning guide in
  `src/features/documentation/` (`adminDocs.js`, `providerDocs.js`,
  `ActionDocs.jsx`) plus EN/DE/AR keys, then run `npm run i18n:check`.
- Never commit `node_modules`, build output, `.env` files or secrets.
