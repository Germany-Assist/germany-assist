# Skill: German and Arabic translations

Use this skill for every user-facing string in Germany Assist: public pages,
auth, onboarding, dashboards, admin, emails, errors, empty states, aria-labels,
placeholders, alt text and bundled catalogue content. The product ships in
**English, German and Arabic**; English is the source catalogue, but a feature
is not done until DE and AR are complete and reviewed.

## Source of truth

- `client/src/i18n/locales/en/base.js` — existing shared keys.
- `client/src/i18n/locales/en/{public,auth,client,provider,admin,service}.js`
  — feature namespaces.
- `de/` and `ar/` mirror the same files and **must expose the same keys**.
- `client/src/i18n/index.jsx` merges the catalogues and exposes
  `useT()` / `useLanguage()`.
- `client/scripts/check-i18n.mjs` enforces key parity, empty values and
  placeholders. Run it after every copy change:

```bash
npm run i18n:check --prefix client
```

`t(key, fallback, params)` supports interpolation. Both of these forms work:

```jsx
t("provider.orders.due", "Due {date}", { date: "12 May" })
t("provider.orders.due", { date: "12 May" })
```

Preserve every `{placeholder}` exactly in all three languages. Prefer the first
form when you also need an English fallback.

Also run the hardcoded-copy audit as a review tool:

```bash
npm run i18n:audit --prefix client
```

CI runs `i18n:check` on every push to `main`, so a missing DE/AR key blocks the
staging deploy.

## Non-negotiable rules

1. **No hardcoded user-facing English.** JSX text, `aria-label`, `title`,
   `placeholder`, `alt`, toast messages, validation errors, empty states and
   button labels all go through `t()`.
2. **Add EN, DE and AR in the same change.** Never add an English key alone.
3. **Use the feature namespace.** Public copy goes in `public.*`, auth in
   `auth.*`, client dashboard in `client.*`, provider portal in `provider.*`,
   admin in `admin.*`, marketplace/service/review/timeline in `service.*`.
   Reuse existing shared keys (`common.*`, `nav.*`, `home.*`) instead of
   duplicating them.
4. **Do not translate dynamic API data.** Provider names, service titles,
   descriptions, review bodies, chat messages and user documents stay in the
   language the author wrote. Translate the surrounding labels and dates.
5. **Bundled content is content too.** Countries, professions, goals, path
   steps and source names that ship in the bundle must have DE/AR copy, either
   as a translated data field or via keys.
6. **Do not translate brand names, legal entity names, IBANs, order IDs,
   emails or URLs.**
7. **Money stays EUR.** Use the existing `money()` / `formatPrice()` helpers
   (`49,00 €`). Do not switch currency by language.
8. **RTL is part of the translation.** Arabic sets `<html dir="rtl">`; test
   every changed screen at 320px and check for horizontal scroll. Icons that
   imply direction use logical placement.
9. **Keep the copy short.** German and Arabic are often longer than English;
   buttons must still fit at 320px.
10. **Legal text is not machine-invented.** Translate the template faithfully,
    keep placeholders such as `[Contact email]`, and keep the “template —
    legal review required” notice. A qualified lawyer still reviews the final
    German/Arabic legal text.

## Tone and register

- **German:** informal `du` across the product (“Dein Konto”, “Du hast …”).
  Use formal `Sie` only inside legal notices where it is conventional. Avoid
  anglicisms when a natural German term exists, but keep established product
  terms (`Dashboard`, `E-Mail`, `Login`).
- **Arabic:** Modern Standard Arabic, neutral and direct. Prefer gender-neutral
  phrasing (`يمكنك`, `لديك`) over masculine-only forms where it reads
  naturally. Keep Western digits for prices, dates, IDs and codes.
- **English:** plain, concise, active voice. Do not add marketing claims that
  are absent from the source.

## Glossary — use consistently

| English | German | Arabic |
|---|---|---|
| Germany Assist | Germany Assist | Germany Assist |
| service (marketplace listing) | Leistung | خدمة |
| service provider | Dienstleister | مزوّد خدمة |
| client | Kunde | عميل |
| customer | Kunde | عميل |
| order | Bestellung | طلب |
| booking | Buchung | حجز |
| dashboard | Dashboard | لوحة التحكم |
| sign in | Anmelden | تسجيل الدخول |
| sign up / create account | Registrieren / Konto erstellen | إنشاء حساب |
| settings | Einstellungen | الإعدادات |
| messages | Nachrichten | الرسائل |
| notifications | Benachrichtigungen | الإشعارات |
| events | Veranstaltungen | الفعاليات |
| saved services / favourites | Gespeicherte Leistungen | الخدمات المحفوظة |
| dispute | Streitfall | نزاع |
| review | Bewertung | تقييم |
| rating | Bewertung | التقييم |
| verification | Verifizierung | التحقق |
| verified | verifiziert | موثّق |
| escrow | Treuhand / Treuhandkonto | الضمان |
| payout / withdrawal | Auszahlung | السحب / الدفعة |
| available balance | Verfügbares Guthaben | الرصيد المتاح |
| service catalogue | Leistungskatalog | كتالوج الخدمات |
| one-time service | Einmalige Leistung | خدمة لمرة واحدة |
| ongoing service / timeline | Laufende Leistung / Zeitplan | خدمة مستمرة / الجدول الزمني |
| variant | Variante | خيار |
| delivery time | Lieferzeit | مدة التسليم |
| pending | Ausstehend | قيد الانتظار |
| active | Aktiv | نشط |
| completed | Abgeschlossen | مكتمل |
| cancelled | Storniert | ملغى |
| refunded | Erstattet | مسترد |
| free | Kostenlos | مجاني |
| price | Preis | السعر |
| Blue Card | Blaue Karte EU | البطاقة الزرقاء |
| city registration (Anmeldung) | Anmeldung | تسجيل العنوان (Anmeldung) |
| GDPR | DSGVO | اللائحة العامة لحماية البيانات (GDPR) |

## Workflow

1. Find every string in the feature you are changing, including attributes and
   error branches.
2. Add the English key to the correct namespace in `en/`.
3. Add the same key to `de/` and `ar/` in the same commit. Translate meaning,
   not word-for-word; keep placeholders and product terms.
4. Replace the JSX/attribute with `t("namespace.key")`. For dynamic values use
   the `{placeholder}` form.
5. Run `npm run i18n:check --prefix client`.
6. Run the feature's browser test in German and Arabic, or add one. At minimum:
   switch language, assert the translated heading/button, assert `<html lang>`
   and `<html dir>`, and check 320px for horizontal scroll.
7. If the copy makes a legal, visa, financial or administrative claim, check it
   against the English source and add the same caveat in DE/AR. Never soften or
   strengthen a legal claim in translation.

## Review checklist

- [ ] Every visible string and accessible label is translated.
- [ ] EN/DE/AR key parity passes.
- [ ] No empty values, no leftover English in DE/AR.
- [ ] Placeholders match exactly.
- [ ] Product glossary terms are consistent.
- [ ] German uses `du`; legal text uses the agreed register.
- [ ] Arabic is MSA, neutral where possible, and reads right-to-left.
- [ ] 320px and RTL layouts have no horizontal scroll.
- [ ] Dates, numbers and EUR prices are formatted consistently.
- [ ] Legal/administrative claims are not altered in meaning.

## Anti-patterns

- Adding `t("...")` only in English and leaving DE/AR for later.
- Reusing a key for two different meanings (“order” as purchase vs. command).
- Translating provider-authored service titles or reviews.
- Concatenating translated fragments in an order that breaks German/Arabic
  grammar. Translate the whole sentence with a placeholder instead.
- Using English plural `s` in DE/AR copy. Rewrite to a count-neutral form.
- Putting Arabic text in an LTR-only container or hard-coding `left`/`right`.
