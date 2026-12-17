# Self-hosted web fonts

These WOFF2 files are served from `/fonts` so the app does not request Google
Fonts on page load. Only the `latin` and `latin-ext` subsets are included
(enough for English, German and other Latin-script locales; Arabic and other
scripts fall back to the system font stack in `src/theme-tokens.css`).

- `instrument-sans/` — Instrument Sans, variable weight 400–700, normal + italic
- `instrument-serif/` — Instrument Serif, regular + italic
- `geist-mono/` — Geist Mono, variable weight 400–500

Each family is licensed under the SIL Open Font License 1.1; the full license
text is in the `OFL.txt` file beside the font files.
