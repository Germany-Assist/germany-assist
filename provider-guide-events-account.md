# Proposed provider guide updates: Events + Account

Proposed changes for `client/src/features/documentation/providerDocs.js` (and the
matching EN/DE/AR provider copy) after the events and account fixes.

## Events → "Create and manage events"

- **Summary**: keep "Publish free live sessions and manage the ones your practice created."
- **s3Title "Manage status."** replace the current text with:
  - EN: "Active events can be marked completed or cancelled. Completed and cancelled events can be archived. Archived events are read-only for providers; contact Germany Assist if an archived event needs to be reactivated. Only admins can reopen an event."
  - DE: "Aktive Events können als abgeschlossen markiert oder abgesagt werden. Abgeschlossene und abgesagte Events können archiviert werden. Archivierte Events sind für Anbieter schreibgeschützt; kontaktiere Germany Assist, wenn ein archiviertes Event reaktiviert werden soll. Nur Admins können ein Event wieder öffnen."
  - AR: "يمكن تعليم الفعاليات النشطة كمكتملة أو إلغاؤها. ويمكن أرشفة الفعاليات المكتملة والملغاة. الفعاليات المؤرشفة للقراءة فقط لدى المزودين؛ تواصل مع Germany Assist إذا احتجت إلى إعادة تفعيل فعالية مؤرشفة. إعادة فتح الفعاليات متاحة للمشرفين فقط."
- **Stats section (add to s1 or a short note)**: describe the two groups on the Events page:
  - "Your events" shows active events, completed events and registrations for events your practice created.
  - "Platform events" shows the same totals for Germany Assist sessions you can register for. Platform counts never include your own event registrations, and your own counts never include platform sessions."
  - Mention that registrations for both scopes are displayed separately.

## Account → Profile timezone

- In the Profile section / Settings → Language & Region docs, state that the
  timezone is one shared preference:
  - "The timezone on your Profile and in Settings → Language & Region is the
    same saved value. Saving it on either page updates both places, and a custom
    IANA timezone such as Asia/Tokyo stays selected until you change it."
  - Clarify that clearing the Profile timezone field does not erase the saved
    custom timezone; enter or select a new value to change it.

## Account → Profile email vs Settings login email

- Profile edit dialog field copy: **Business email** — "Shown on your public
  profile and used for business contact. This is separate from the email you
  sign in with." Changing it updates the provider profile business email, not
  the account login.
- Settings → Account & Security card: **Login email** — "Use this email to sign
  in. It is managed by your account and cannot be edited here; your public
  business email is edited on the Profile page." The login email is read-only
  here.
- Validation message in Profile: "Enter a valid business email address."

## Account → Language & Region saved language

- Document the reconciliation rule:
  - "Your saved interface language follows your provider account. On a device
    with no saved language choice, signing in to the provider portal applies the
    language saved in Settings → Language & Region. If this browser already has
    an explicit language choice (for example from the language switcher), that
    choice is kept; saving the region form stores the current language back to
    your provider account."
  - Selecting a language in Settings applies it immediately and saves it with
    the provider settings; if saving fails, the previous language is restored.
