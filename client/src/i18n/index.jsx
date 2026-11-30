/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "de", label: "Deutsch", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
];

const dictionaries = {
  en: {
    "nav.home": "Home",
    "nav.services": "Services",
    "nav.events": "Events",
    "nav.jobs": "Jobs",
    "nav.about": "About",
    "nav.login": "Log in",
    "nav.signup": "Get started",
    "nav.dashboard": "Dashboard",
    "footer.company": "Company",
    "footer.legal": "Legal",
    "footer.terms": "Terms of Service",
    "footer.privacy": "Privacy Policy",
    "footer.imprint": "Imprint",
    "common.email": "Email address",
    "common.password": "Password",
    "common.continue": "Continue",
    "common.back": "Back",
    "common.save": "Save changes",
    "common.cancel": "Cancel",
    "common.loading": "Loading…",
    "common.error": "Something went wrong. Please try again.",
    "common.or": "or",
    "common.optional": "Optional",
    "common.required": "Required",
    "common.close": "Close",
    "common.retry": "Try again",
    "common.home": "Home",
    "common.firstName": "First name",
    "common.lastName": "Last name",
    "common.phone": "Phone number",
    "common.nationality": "Nationality",
    "common.countryOfResidence": "Country of residence",
    "common.companyName": "Company name",
    "common.confirmPassword": "Confirm password",
    "common.showPassword": "Show password",
    "common.hidePassword": "Hide password",
    "common.errorTitle": "Something went wrong",
    "common.errorBody":
      "We couldn't load this page. Your data is safe — please try again.",
    "common.skipToContent": "Skip to main content",
    "common.language": "Language",

    "home.goodMorning": "Good morning",
    "home.goodAfternoon": "Good afternoon",
    "home.goodEvening": "Good evening",
    "home.yourAccount": "Your account",
    "home.roleClient": "Client",
    "home.roleProvider": "Service provider",
    "home.roleAdmin": "Admin",
    "home.clientIntro":
      "Here is what is happening with your orders, saved services and events.",
    "home.providerIntro":
      "Here is a snapshot of your orders, earnings and listings.",
    "home.adminIntro":
      "Here is the latest platform activity and what needs your approval.",
    "home.openDashboard": "Open dashboard",
    "home.browseServices": "Browse services",
    "home.verified": "Verified",
    "home.atAGlance": "At a glance",
    "home.dataUnavailable":
      "Some live details could not be loaded. Open your dashboard to retry.",
    "home.platformServices": "Platform services",
    "home.pendingApprovals": "Pending approvals",
    "home.orders": "Orders",
    "home.platformRevenue": "Platform revenue",
    "home.availableBalance": "Available balance",
    "home.readyToWithdraw": "Ready to withdraw",
    "home.inEscrow": "In escrow",
    "home.heldUntilDelivery": "Held until delivery",
    "home.activeOrders": "Active orders",
    "home.listedServices": "Listed services",
    "home.openDisputes": "Open disputes",
    "home.savedServices": "Saved services",
    "home.unreadNotifications": "Unread notifications",
    "home.servicesAwaitingReview": "service(s) awaiting review",
    "home.approveOrReject":
      "Approve or reject submissions so providers can publish.",
    "home.reviewServices": "Review services",
    "home.verificationRequests": "verification request(s)",
    "home.reviewDocuments":
      "Check uploaded identity and business documents.",
    "home.reviewApprovals": "Review approvals",
    "home.newOrder": "New order",
    "home.orderNeedsAcceptance":
      "A client is waiting for you to accept this order.",
    "home.reviewOrder": "Review order",
    "home.servicesNeedAttention": "service(s) need attention",
    "home.finishOrFix":
      "Finish drafts, resubmit rejected listings or check review status.",
    "home.withdrawFunds": "Withdraw your available balance",
    "home.fundsReady":
      "Released earnings can be paid out to your bank account.",
    "home.withdraw": "Withdraw funds",
    "home.order": "Order",
    "home.awaitingCompletion": "is awaiting completion",
    "home.reviewDelivery":
      "Review the delivery and confirm everything matches the agreement.",
    "home.openDisputeFor": "Open dispute for order",
    "home.disputeWaiting":
      "The provider or our team may be waiting for your input.",
    "home.openDispute": "Open dispute",
    "home.unreadNotificationsLower": "unread notification(s)",
    "home.catchUp": "See what changed since your last visit.",
    "home.viewNotifications": "View notifications",
    "home.upcomingEvent": "Upcoming event",
    "home.viewEvents": "View events",
    "home.services": "Services",
    "home.users": "Users",
    "home.verification": "Verification",
    "home.finance": "Finance",
    "home.myServices": "My services",
    "home.messages": "Messages",
    "home.events": "Events",
    "home.nextSteps": "Next steps",
    "home.nextStepsHint": "The items that need your attention first.",
    "home.viewAll": "View all",
    "home.allCaughtUp": "You're all caught up.",
    "home.allCaughtUpHint":
      "New orders, messages and approvals will appear here.",
    "home.quickLinks": "Quick links",
    "home.quickLinksHint": "Jump straight to the page you need.",
    "home.recentOrders": "Recent orders",
    "home.noOrders": "No orders yet. New orders will appear here.",
    "home.disputed": "Disputed",
    "home.recommendedServices": "Recommended services",
    "home.servicesForMove": "Services for your move",
    "home.recommendedSubtitle":
      "Approved services from verified providers, ready to book when you need them.",
    "home.servicesSubtitle":
      "A sample of approved services from verified providers. Browse the full catalogue to compare categories, prices, and ratings.",

    "auth.signin.eyebrow": "Welcome back",
    "auth.signin.title": "Sign in to your account",
    "auth.signin.subtitle":
      "Sign in to access your dashboard and connect with services.",
    "auth.signin.emailLabel": "Email address",
    "auth.signin.passwordLabel": "Password",
    "auth.signin.remember": "Remember me",
    "auth.signin.forgot": "Forgot password?",
    "auth.signin.submit": "Sign in",
    "auth.signin.submitting": "Signing in…",
    "auth.signin.noAccount": "Don't have an account?",
    "auth.signin.createAccount": "Create one for free",
    "auth.signin.orEmail": "or sign in with email",
    "auth.signin.google": "Sign in with Google",
    "auth.signin.verified": "Email verified — sign in to continue",
    "auth.signin.redirectHint": "You'll be taken back where you left off.",

    "auth.2fa.title": "Two-factor authentication",
    "auth.2fa.subtitle":
      "Enter the 6-digit code from your authenticator app to finish signing in.",
    "auth.2fa.label": "Authentication code",
    "auth.2fa.codeLabel": "Code digit",
    "auth.2fa.verify": "Verify and sign in",
    "auth.2fa.verifying": "Verifying…",
    "auth.2fa.resend": "Send a new code",
    "auth.2fa.resending": "Sending…",
    "auth.2fa.back": "Back to sign in",
    "auth.2fa.codeRequired": "Enter the 6-digit authentication code.",
    "auth.2fa.sent": "A new code has been sent. Check your email or app.",
    "auth.2fa.pending": "Checking your code…",

    "auth.signup.almostTitle": "Almost there",
    "auth.signup.almostSubtitle":
      "Your basic account is ready. Would you like to add profile details and documents now?",
    "auth.signup.addDetails": "Add profile details",
    "auth.signup.addDetailsBody":
      "Adding a photo, location and documents helps verify your account faster. You can always do this later from your dashboard.",
    "auth.signup.addDetailsCta": "Yes, add details",
    "auth.signup.skip": "Skip for now — verify my email",
    "auth.signup.optionalDocs": "Optional — you can add documents later from your dashboard.",
    "auth.signup.providerDocsRequired":
      "An ID document is required before a provider profile can be published.",
    "auth.signup.docsRequiredError":
      "Please upload your ID document to submit, or choose “Skip for now”.",
    "auth.signup.businessDocsRequiredError":
      "Please upload your business registration document to submit, or choose “Skip for now”.",
    "auth.signup.skipNote":
      "Skipping keeps your account unverified until you upload your documents.",

    "auth.verify.title": "Verify your email",
    "auth.verify.subtitle":
      "We sent an 8-character verification code to your email. Enter it below to activate your account.",
    "auth.verify.label": "Verification code",
    "auth.verify.charLabel": "Verification code character",
    "auth.verify.submit": "Verify and activate",
    "auth.verify.verifying": "Verifying…",
    "auth.verify.resend": "Resend code",
    "auth.verify.resendIn": "Resend code in",
    "auth.verify.didntReceive": "Didn't receive it?",
    "auth.verify.invalid": "Invalid verification code. Please try again.",
    "auth.verify.sent": "A new verification code has been sent.",
    "auth.verify.pending": "Verifying your code…",

    "auth.forgot.title": "Forgot your password?",
    "auth.forgot.subtitle":
      "Enter your email and we'll send you a reset code.",
    "auth.forgot.send": "Send reset code",
    "auth.forgot.sending": "Sending…",
    "auth.forgot.checkEmail": "Check your email",
    "auth.forgot.sentTo": "We sent an 8-character code to",
    "auth.forgot.verify": "Verify code",
    "auth.forgot.verifying": "Verifying…",
    "auth.forgot.newPassword": "Create new password",
    "auth.forgot.newPasswordSubtitle":
      "Choose a strong password you haven't used before.",
    "auth.forgot.newPasswordLabel": "New password",
    "auth.forgot.reset": "Reset password",
    "auth.forgot.resetting": "Resetting…",
    "auth.forgot.remembered": "Remembered it?",
    "auth.forgot.signIn": "Sign in instead",
    "auth.forgot.useDifferent": "Use a different email",
    "auth.forgot.backToCode": "Back to code",
    "auth.forgot.successTitle": "Password reset",
    "auth.forgot.successBody":
      "Your password has been updated successfully. You can now sign in with your new password.",
    "auth.forgot.goSignIn": "Go to sign in",
    "auth.forgot.newCodeSent": "New code sent! Check your inbox.",
    "auth.forgot.codeRequired": "Please enter the 8-character code.",

    "legal.templateTitle": "Template — legal review required",
    "legal.templateNotice":
      "This page is a working template. The placeholders below must be replaced with verified company details and reviewed by a qualified lawyer before launch.",
    "legal.translationPending":
      "A professional translation of this legal text is pending. The English version is authoritative.",
    "legal.lastUpdated": "Last updated",
    "legal.onThisPage": "On this page",
    "legal.questions": "Questions about this page?",
    "legal.contactPlaceholder": "Write to [Contact email].",
    "legal.terms.title": "Terms of Service",
    "legal.terms.intro":
      "These Terms govern your use of the Germany Assist platform, including the marketplace, dashboards, messaging and payment features.",
    "legal.privacy.title": "Privacy Policy",
    "legal.privacy.intro":
      "This policy explains what personal data Germany Assist processes, why we process it, and the rights you have under the EU General Data Protection Regulation (GDPR).",
    "legal.imprint.title": "Imprint",
    "legal.imprint.intro":
      "Provider identification and contact details required by German law (Impressum).",
    "legal.backHome": "Back to home",
  },
  de: {
    "nav.home": "Start",
    "nav.services": "Leistungen",
    "nav.events": "Events",
    "nav.jobs": "Jobs",
    "nav.about": "Über uns",
    "nav.login": "Anmelden",
    "nav.signup": "Loslegen",
    "nav.dashboard": "Dashboard",
    "footer.company": "Unternehmen",
    "footer.legal": "Rechtliches",
    "footer.terms": "Nutzungsbedingungen",
    "footer.privacy": "Datenschutz",
    "footer.imprint": "Impressum",
    "common.email": "E-Mail-Adresse",
    "common.password": "Passwort",
    "common.continue": "Weiter",
    "common.back": "Zurück",
    "common.save": "Änderungen speichern",
    "common.cancel": "Abbrechen",
    "common.loading": "Wird geladen…",
    "common.error": "Etwas ist schiefgelaufen. Bitte erneut versuchen.",
    "common.or": "oder",
    "common.optional": "Optional",
    "common.required": "Pflichtfeld",
    "common.close": "Schließen",
    "common.retry": "Erneut versuchen",
    "common.home": "Startseite",
    "common.firstName": "Vorname",
    "common.lastName": "Nachname",
    "common.phone": "Telefonnummer",
    "common.nationality": "Staatsangehörigkeit",
    "common.countryOfResidence": "Wohnsitzland",
    "common.companyName": "Firmenname",
    "common.confirmPassword": "Passwort bestätigen",
    "common.showPassword": "Passwort anzeigen",
    "common.hidePassword": "Passwort verbergen",
    "common.errorTitle": "Etwas ist schiefgelaufen",
    "common.errorBody":
      "Diese Seite konnte nicht geladen werden. Deine Daten sind sicher — bitte versuche es erneut.",
    "common.skipToContent": "Zum Hauptinhalt springen",
    "common.language": "Sprache",

    "home.goodMorning": "Guten Morgen",
    "home.goodAfternoon": "Guten Tag",
    "home.goodEvening": "Guten Abend",
    "home.yourAccount": "Dein Konto",
    "home.roleClient": "Kunde",
    "home.roleProvider": "Dienstleister",
    "home.roleAdmin": "Admin",
    "home.clientIntro":
      "Hier siehst du, was bei deinen Bestellungen, gespeicherten Leistungen und Veranstaltungen passiert.",
    "home.providerIntro":
      "Hier ist ein Überblick über deine Bestellungen, Einnahmen und Inserate.",
    "home.adminIntro":
      "Hier ist die neueste Plattformaktivität und was deine Freigabe braucht.",
    "home.openDashboard": "Dashboard öffnen",
    "home.browseServices": "Leistungen entdecken",
    "home.verified": "Verifiziert",
    "home.atAGlance": "Auf einen Blick",
    "home.dataUnavailable":
      "Einige Live-Details konnten nicht geladen werden. Öffne dein Dashboard, um es erneut zu versuchen.",
    "home.platformServices": "Plattform-Leistungen",
    "home.pendingApprovals": "Offene Freigaben",
    "home.orders": "Bestellungen",
    "home.platformRevenue": "Plattformumsatz",
    "home.availableBalance": "Verfügbares Guthaben",
    "home.readyToWithdraw": "Zur Auszahlung bereit",
    "home.inEscrow": "Im Treuhandkonto",
    "home.heldUntilDelivery": "Bis zur Lieferung gehalten",
    "home.activeOrders": "Aktive Bestellungen",
    "home.listedServices": "Gelistete Leistungen",
    "home.openDisputes": "Offene Streitfälle",
    "home.savedServices": "Gespeicherte Leistungen",
    "home.unreadNotifications": "Ungelesene Benachrichtigungen",
    "home.servicesAwaitingReview": "Leistung(en) warten auf Prüfung",
    "home.approveOrReject":
      "Genehmige oder lehne Einreichungen ab, damit Anbieter veröffentlichen können.",
    "home.reviewServices": "Leistungen prüfen",
    "home.verificationRequests": "Verifizierungsanfrage(n)",
    "home.reviewDocuments":
      "Prüfe hochgeladene Identitäts- und Geschäftsdokumente.",
    "home.reviewApprovals": "Freigaben prüfen",
    "home.newOrder": "Neue Bestellung",
    "home.orderNeedsAcceptance":
      "Ein Kunde wartet darauf, dass du diese Bestellung annimmst.",
    "home.reviewOrder": "Bestellung prüfen",
    "home.servicesNeedAttention": "Leistung(en) brauchen Aufmerksamkeit",
    "home.finishOrFix":
      "Vervollständige Entwürfe, reiche abgelehnte Inserate erneut ein oder prüfe den Status.",
    "home.withdrawFunds": "Verfügbares Guthaben auszahlen",
    "home.fundsReady":
      "Freigegebene Einnahmen können auf dein Bankkonto ausgezahlt werden.",
    "home.withdraw": "Guthaben auszahlen",
    "home.order": "Bestellung",
    "home.awaitingCompletion": "wartet auf Abschluss",
    "home.reviewDelivery":
      "Prüfe die Lieferung und bestätige, dass alles der Vereinbarung entspricht.",
    "home.openDisputeFor": "Offener Streitfall für Bestellung",
    "home.disputeWaiting":
      "Der Anbieter oder unser Team wartet möglicherweise auf deine Rückmeldung.",
    "home.openDispute": "Streitfall öffnen",
    "home.unreadNotificationsLower": "ungelesene Benachrichtigung(en)",
    "home.catchUp": "Sieh, was sich seit deinem letzten Besuch geändert hat.",
    "home.viewNotifications": "Benachrichtigungen ansehen",
    "home.upcomingEvent": "Kommende Veranstaltung",
    "home.viewEvents": "Veranstaltungen ansehen",
    "home.services": "Leistungen",
    "home.users": "Benutzer",
    "home.verification": "Verifizierung",
    "home.finance": "Finanzen",
    "home.myServices": "Meine Leistungen",
    "home.messages": "Nachrichten",
    "home.events": "Veranstaltungen",
    "home.nextSteps": "Nächste Schritte",
    "home.nextStepsHint": "Die Punkte, die zuerst deine Aufmerksamkeit brauchen.",
    "home.viewAll": "Alle ansehen",
    "home.allCaughtUp": "Du bist auf dem neuesten Stand.",
    "home.allCaughtUpHint":
      "Neue Bestellungen, Nachrichten und Freigaben erscheinen hier.",
    "home.quickLinks": "Schnellzugriff",
    "home.quickLinksHint": "Direkt zur gewünschten Seite springen.",
    "home.recentOrders": "Letzte Bestellungen",
    "home.noOrders": "Noch keine Bestellungen. Neue Bestellungen erscheinen hier.",
    "home.disputed": "Strittig",
    "home.recommendedServices": "Empfohlene Leistungen",
    "home.servicesForMove": "Leistungen für deinen Umzug",
    "home.recommendedSubtitle":
      "Geprüfte Leistungen verifizierter Anbieter, buchbar, wenn du sie brauchst.",
    "home.servicesSubtitle":
      "Eine Auswahl geprüfter Leistungen verifizierter Anbieter. Durchsuche den Katalog, um Kategorien, Preise und Bewertungen zu vergleichen.",

    "auth.signin.eyebrow": "Willkommen zurück",
    "auth.signin.title": "In dein Konto anmelden",
    "auth.signin.subtitle":
      "Melde dich an, um dein Dashboard und deine Services zu erreichen.",
    "auth.signin.emailLabel": "E-Mail-Adresse",
    "auth.signin.passwordLabel": "Passwort",
    "auth.signin.remember": "Angemeldet bleiben",
    "auth.signin.forgot": "Passwort vergessen?",
    "auth.signin.submit": "Anmelden",
    "auth.signin.submitting": "Anmeldung läuft…",
    "auth.signin.noAccount": "Noch kein Konto?",
    "auth.signin.createAccount": "Kostenlos erstellen",
    "auth.signin.orEmail": "oder mit E-Mail anmelden",
    "auth.signin.google": "Mit Google anmelden",
    "auth.signin.verified": "E-Mail bestätigt — melde dich an, um fortzufahren",
    "auth.signin.redirectHint": "Du wirst zu deinem vorherigen Ziel zurückgeleitet.",

    "auth.2fa.title": "Zwei-Faktor-Authentifizierung",
    "auth.2fa.subtitle":
      "Gib den 6-stelligen Code aus deiner Authenticator-App ein, um die Anmeldung abzuschließen.",
    "auth.2fa.label": "Authentifizierungscode",
    "auth.2fa.codeLabel": "Code-Ziffer",
    "auth.2fa.verify": "Bestätigen und anmelden",
    "auth.2fa.verifying": "Wird geprüft…",
    "auth.2fa.resend": "Neuen Code senden",
    "auth.2fa.resending": "Wird gesendet…",
    "auth.2fa.back": "Zurück zur Anmeldung",
    "auth.2fa.codeRequired": "Bitte gib den 6-stelligen Code ein.",
    "auth.2fa.sent": "Ein neuer Code wurde gesendet. Prüfe deine E-Mails oder App.",
    "auth.2fa.pending": "Code wird geprüft…",

    "auth.signup.almostTitle": "Fast geschafft",
    "auth.signup.almostSubtitle":
      "Dein Basiskonto ist bereit. Möchtest du jetzt Profildetails und Dokumente hinzufügen?",
    "auth.signup.addDetails": "Profildetails hinzufügen",
    "auth.signup.addDetailsBody":
      "Foto, Standort und Dokumente beschleunigen die Verifizierung. Du kannst das jederzeit später im Dashboard nachholen.",
    "auth.signup.addDetailsCta": "Ja, Details hinzufügen",
    "auth.signup.skip": "Jetzt überspringen — E-Mail bestätigen",
    "auth.signup.optionalDocs":
      "Optional — Dokumente kannst du später im Dashboard hochladen.",
    "auth.signup.providerDocsRequired":
      "Ein Ausweisdokument ist erforderlich, bevor ein Anbieterprofil veröffentlicht werden kann.",
    "auth.signup.docsRequiredError":
      "Bitte lade dein Ausweisdokument hoch oder wähle „Jetzt überspringen“.",
    "auth.signup.businessDocsRequiredError":
      "Bitte lade deine Gewerbeanmeldung hoch oder wähle „Jetzt überspringen“.",
    "auth.signup.skipNote":
      "Beim Überspringen bleibt dein Konto unverifiziert, bis du deine Dokumente hochlädst.",

    "auth.verify.title": "E-Mail bestätigen",
    "auth.verify.subtitle":
      "Wir haben einen 8-stelligen Code an deine E-Mail gesendet. Gib ihn unten ein, um dein Konto zu aktivieren.",
    "auth.verify.label": "Bestätigungscode",
    "auth.verify.charLabel": "Zeichen des Bestätigungscodes",
    "auth.verify.submit": "Bestätigen und aktivieren",
    "auth.verify.verifying": "Wird geprüft…",
    "auth.verify.resend": "Code erneut senden",
    "auth.verify.resendIn": "Code erneut senden in",
    "auth.verify.didntReceive": "Nichts erhalten?",
    "auth.verify.invalid": "Ungültiger Bestätigungscode. Bitte erneut versuchen.",
    "auth.verify.sent": "Ein neuer Bestätigungscode wurde gesendet.",
    "auth.verify.pending": "Code wird geprüft…",

    "auth.forgot.title": "Passwort vergessen?",
    "auth.forgot.subtitle":
      "Gib deine E-Mail ein und wir senden dir einen Reset-Code.",
    "auth.forgot.send": "Reset-Code senden",
    "auth.forgot.sending": "Wird gesendet…",
    "auth.forgot.checkEmail": "Prüfe deine E-Mails",
    "auth.forgot.sentTo": "Wir haben einen 8-stelligen Code gesendet an",
    "auth.forgot.verify": "Code bestätigen",
    "auth.forgot.verifying": "Wird geprüft…",
    "auth.forgot.newPassword": "Neues Passwort erstellen",
    "auth.forgot.newPasswordSubtitle":
      "Wähle ein starkes Passwort, das du noch nicht verwendet hast.",
    "auth.forgot.newPasswordLabel": "Neues Passwort",
    "auth.forgot.reset": "Passwort zurücksetzen",
    "auth.forgot.resetting": "Wird zurückgesetzt…",
    "auth.forgot.remembered": "Wieder eingefallen?",
    "auth.forgot.signIn": "Stattdessen anmelden",
    "auth.forgot.useDifferent": "Andere E-Mail verwenden",
    "auth.forgot.backToCode": "Zurück zum Code",
    "auth.forgot.successTitle": "Passwort zurückgesetzt",
    "auth.forgot.successBody":
      "Dein Passwort wurde erfolgreich geändert. Du kannst dich jetzt mit dem neuen Passwort anmelden.",
    "auth.forgot.goSignIn": "Zur Anmeldung",
    "auth.forgot.newCodeSent": "Neuer Code gesendet! Prüfe deinen Posteingang.",
    "auth.forgot.codeRequired": "Bitte gib den 8-stelligen Code ein.",

    "legal.templateTitle": "Vorlage — rechtliche Prüfung erforderlich",
    "legal.templateNotice":
      "Diese Seite ist eine Arbeitsvorlage. Die Platzhalter müssen durch geprüfte Unternehmensangaben ersetzt und vor dem Start von einer qualifizierten Rechtsanwältin oder einem Rechtsanwalt geprüft werden.",
    "legal.translationPending":
      "Eine professionelle Übersetzung dieses Rechtstextes steht noch aus. Die englische Fassung ist maßgeblich.",
    "legal.lastUpdated": "Zuletzt aktualisiert",
    "legal.onThisPage": "Auf dieser Seite",
    "legal.questions": "Fragen zu dieser Seite?",
    "legal.contactPlaceholder": "Schreibe an [Kontakt-E-Mail].",
    "legal.terms.title": "Nutzungsbedingungen",
    "legal.terms.intro":
      "Diese Bedingungen regeln die Nutzung der Germany-Assist-Plattform, einschließlich Marktplatz, Dashboards, Nachrichten und Zahlungsfunktionen.",
    "legal.privacy.title": "Datenschutzerklärung",
    "legal.privacy.intro":
      "Diese Erklärung beschreibt, welche personenbezogenen Daten Germany Assist verarbeitet, warum und welche Rechte dir nach der EU-Datenschutz-Grundverordnung (DSGVO) zustehen.",
    "legal.imprint.title": "Impressum",
    "legal.imprint.intro":
      "Anbieterkennzeichnung und Kontaktdaten nach deutschem Recht (Impressum).",
    "legal.backHome": "Zur Startseite",
  },
  ar: {
    "nav.home": "الرئيسية",
    "nav.services": "الخدمات",
    "nav.events": "الفعاليات",
    "nav.jobs": "الوظائف",
    "nav.about": "من نحن",
    "nav.login": "تسجيل الدخول",
    "nav.signup": "ابدأ الآن",
    "nav.dashboard": "لوحة التحكم",
    "footer.company": "الشركة",
    "footer.legal": "قانوني",
    "footer.terms": "شروط الخدمة",
    "footer.privacy": "سياسة الخصوصية",
    "footer.imprint": "بيانات الناشر",
    "common.email": "البريد الإلكتروني",
    "common.password": "كلمة المرور",
    "common.continue": "متابعة",
    "common.back": "رجوع",
    "common.save": "حفظ التغييرات",
    "common.cancel": "إلغاء",
    "common.loading": "جارٍ التحميل…",
    "common.error": "حدث خطأ ما. يرجى المحاولة مرة أخرى.",
    "common.or": "أو",
    "common.optional": "اختياري",
    "common.required": "مطلوب",
    "common.close": "إغلاق",
    "common.retry": "إعادة المحاولة",
    "common.home": "الرئيسية",
    "common.firstName": "الاسم الأول",
    "common.lastName": "اسم العائلة",
    "common.phone": "رقم الهاتف",
    "common.nationality": "الجنسية",
    "common.countryOfResidence": "بلد الإقامة",
    "common.companyName": "اسم الشركة",
    "common.confirmPassword": "تأكيد كلمة المرور",
    "common.showPassword": "إظهار كلمة المرور",
    "common.hidePassword": "إخفاء كلمة المرور",
    "common.errorTitle": "حدث خطأ ما",
    "common.errorBody":
      "تعذّر تحميل هذه الصفحة. بياناتك في أمان — يرجى المحاولة مرة أخرى.",
    "common.skipToContent": "الانتقال إلى المحتوى الرئيسي",
    "common.language": "اللغة",

    "home.goodMorning": "صباح الخير",
    "home.goodAfternoon": "طاب يومك",
    "home.goodEvening": "مساء الخير",
    "home.yourAccount": "حسابك",
    "home.roleClient": "عميل",
    "home.roleProvider": "مزوّد خدمة",
    "home.roleAdmin": "مشرف",
    "home.clientIntro":
      "إليك ما يحدث في طلباتك وخدماتك المحفوظة وفعالياتك.",
    "home.providerIntro": "إليك لمحة عن طلباتك وأرباحك وخدماتك.",
    "home.adminIntro":
      "إليك أحدث نشاط على المنصة وما يحتاج إلى موافقتك.",
    "home.openDashboard": "فتح لوحة التحكم",
    "home.browseServices": "تصفح الخدمات",
    "home.verified": "موثّق",
    "home.atAGlance": "نظرة سريعة",
    "home.dataUnavailable":
      "تعذّر تحميل بعض التفاصيل المباشرة. افتح لوحة التحكم للمحاولة مجددًا.",
    "home.platformServices": "خدمات المنصة",
    "home.pendingApprovals": "الموافقات المعلّقة",
    "home.orders": "الطلبات",
    "home.platformRevenue": "إيرادات المنصة",
    "home.availableBalance": "الرصيد المتاح",
    "home.readyToWithdraw": "جاهز للسحب",
    "home.inEscrow": "في الضمان",
    "home.heldUntilDelivery": "محتجز حتى التسليم",
    "home.activeOrders": "الطلبات النشطة",
    "home.listedServices": "الخدمات المدرجة",
    "home.openDisputes": "النزاعات المفتوحة",
    "home.savedServices": "الخدمات المحفوظة",
    "home.unreadNotifications": "الإشعارات غير المقروءة",
    "home.servicesAwaitingReview": "خدمة (خدمات) بانتظار المراجعة",
    "home.approveOrReject":
      "وافق على الطلبات أو ارفضها حتى يتمكن المزوّدون من النشر.",
    "home.reviewServices": "مراجعة الخدمات",
    "home.verificationRequests": "طلب (طلبات) تحقق",
    "home.reviewDocuments": "راجع مستندات الهوية والأعمال المرفوعة.",
    "home.reviewApprovals": "مراجعة الموافقات",
    "home.newOrder": "طلب جديد",
    "home.orderNeedsAcceptance": "عميل ينتظر قبولك لهذا الطلب.",
    "home.reviewOrder": "مراجعة الطلب",
    "home.servicesNeedAttention": "خدمة (خدمات) تحتاج إلى انتباه",
    "home.finishOrFix":
      "أكمل المسودات أو أعد إرسال الخدمات المرفوضة أو تحقق من حالة المراجعة.",
    "home.withdrawFunds": "اسحب رصيدك المتاح",
    "home.fundsReady": "يمكن سحب الأرباح المحرّرة إلى حسابك البنكي.",
    "home.withdraw": "سحب الأموال",
    "home.order": "طلب",
    "home.awaitingCompletion": "بانتظار الإكمال",
    "home.reviewDelivery": "راجع التسليم وتأكد من مطابقته للاتفاق.",
    "home.openDisputeFor": "نزاع مفتوح للطلب",
    "home.disputeWaiting": "قد ينتظر المزوّد أو فريقنا ردّك.",
    "home.openDispute": "فتح نزاع",
    "home.unreadNotificationsLower": "إشعار (إشعارات) غير مقروء",
    "home.catchUp": "اطّلع على ما تغيّر منذ زيارتك الأخيرة.",
    "home.viewNotifications": "عرض الإشعارات",
    "home.upcomingEvent": "فعالية قادمة",
    "home.viewEvents": "عرض الفعاليات",
    "home.services": "الخدمات",
    "home.users": "المستخدمون",
    "home.verification": "التحقق",
    "home.finance": "المالية",
    "home.myServices": "خدماتي",
    "home.messages": "الرسائل",
    "home.events": "الفعاليات",
    "home.nextSteps": "الخطوات التالية",
    "home.nextStepsHint": "العناصر التي تحتاج إلى انتباهك أولًا.",
    "home.viewAll": "عرض الكل",
    "home.allCaughtUp": "لا يوجد شيء معلّق.",
    "home.allCaughtUpHint":
      "ستظهر هنا الطلبات والرسائل والموافقات الجديدة.",
    "home.quickLinks": "روابط سريعة",
    "home.quickLinksHint": "انتقل مباشرة إلى الصفحة التي تحتاجها.",
    "home.recentOrders": "أحدث الطلبات",
    "home.noOrders": "لا توجد طلبات بعد. ستظهر الطلبات الجديدة هنا.",
    "home.disputed": "متنازع عليه",
    "home.recommendedServices": "خدمات مقترحة",
    "home.servicesForMove": "خدمات لانتقالك",
    "home.recommendedSubtitle":
      "خدمات معتمدة من مزوّدين موثّقين، جاهزة للحجز عند الحاجة.",
    "home.servicesSubtitle":
      "عينة من الخدمات المعتمدة من مزوّدين موثّقين. تصفح الكتالوج لمقارنة الفئات والأسعار والتقييمات.",

    "auth.signin.eyebrow": "مرحبًا بعودتك",
    "auth.signin.title": "تسجيل الدخول إلى حسابك",
    "auth.signin.subtitle":
      "سجّل الدخول للوصول إلى لوحة التحكم والتواصل مع الخدمات.",
    "auth.signin.emailLabel": "البريد الإلكتروني",
    "auth.signin.passwordLabel": "كلمة المرور",
    "auth.signin.remember": "تذكّرني",
    "auth.signin.forgot": "هل نسيت كلمة المرور؟",
    "auth.signin.submit": "تسجيل الدخول",
    "auth.signin.submitting": "جارٍ تسجيل الدخول…",
    "auth.signin.noAccount": "ليس لديك حساب؟",
    "auth.signin.createAccount": "أنشئ حسابًا مجانيًا",
    "auth.signin.orEmail": "أو سجّل الدخول بالبريد الإلكتروني",
    "auth.signin.google": "تسجيل الدخول عبر Google",
    "auth.signin.verified": "تم تأكيد البريد الإلكتروني — سجّل الدخول للمتابعة",
    "auth.signin.redirectHint": "سيتم إرجاعك إلى الصفحة التي كنت فيها.",

    "auth.2fa.title": "المصادقة الثنائية",
    "auth.2fa.subtitle":
      "أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة لإكمال تسجيل الدخول.",
    "auth.2fa.label": "رمز المصادقة",
    "auth.2fa.codeLabel": "رقم الرمز",
    "auth.2fa.verify": "تحقق وسجّل الدخول",
    "auth.2fa.verifying": "جارٍ التحقق…",
    "auth.2fa.resend": "إرسال رمز جديد",
    "auth.2fa.resending": "جارٍ الإرسال…",
    "auth.2fa.back": "العودة إلى تسجيل الدخول",
    "auth.2fa.codeRequired": "أدخل رمز المصادقة المكوّن من 6 أرقام.",
    "auth.2fa.sent": "تم إرسال رمز جديد. تحقق من بريدك أو تطبيقك.",
    "auth.2fa.pending": "جارٍ التحقق من الرمز…",

    "auth.signup.almostTitle": "أوشكنا على الانتهاء",
    "auth.signup.almostSubtitle":
      "حسابك الأساسي جاهز. هل تريد إضافة تفاصيل الملف الشخصي والمستندات الآن؟",
    "auth.signup.addDetails": "إضافة تفاصيل الملف",
    "auth.signup.addDetailsBody":
      "إضافة صورة وموقع ومستندات تساعد في تسريع التحقق. يمكنك القيام بذلك لاحقًا من لوحة التحكم.",
    "auth.signup.addDetailsCta": "نعم، أضف التفاصيل",
    "auth.signup.skip": "تخطّي الآن — أكّد بريدي الإلكتروني",
    "auth.signup.optionalDocs":
      "اختياري — يمكنك إضافة المستندات لاحقًا من لوحة التحكم.",
    "auth.signup.providerDocsRequired":
      "مستند الهوية مطلوب قبل نشر ملف مقدّم الخدمة.",
    "auth.signup.docsRequiredError":
      "يرجى تحميل مستند الهوية للإرسال، أو اختيار «تخطّي الآن».",
    "auth.signup.businessDocsRequiredError":
      "يرجى تحميل مستند السجل التجاري للإرسال، أو اختيار «تخطّي الآن».",
    "auth.signup.skipNote":
      "التخطّي يبقي حسابك غير موثّق حتى تحمّل مستنداتك.",

    "auth.verify.title": "أكّد بريدك الإلكتروني",
    "auth.verify.subtitle":
      "أرسلنا رمزًا مكوّنًا من 8 أحرف إلى بريدك. أدخله أدناه لتنشيط حسابك.",
    "auth.verify.label": "رمز التحقق",
    "auth.verify.charLabel": "حرف من رمز التحقق",
    "auth.verify.submit": "تحقق وفعّل",
    "auth.verify.verifying": "جارٍ التحقق…",
    "auth.verify.resend": "إعادة إرسال الرمز",
    "auth.verify.resendIn": "إعادة الإرسال خلال",
    "auth.verify.didntReceive": "لم يصلك؟",
    "auth.verify.invalid": "رمز التحقق غير صالح. يرجى المحاولة مجددًا.",
    "auth.verify.sent": "تم إرسال رمز تحقق جديد.",
    "auth.verify.pending": "جارٍ التحقق من رمزك…",

    "auth.forgot.title": "هل نسيت كلمة المرور؟",
    "auth.forgot.subtitle": "أدخل بريدك الإلكتروني وسنرسل لك رمز إعادة التعيين.",
    "auth.forgot.send": "إرسال رمز إعادة التعيين",
    "auth.forgot.sending": "جارٍ الإرسال…",
    "auth.forgot.checkEmail": "تحقق من بريدك الإلكتروني",
    "auth.forgot.sentTo": "أرسلنا رمزًا من 8 أحرف إلى",
    "auth.forgot.verify": "تحقق من الرمز",
    "auth.forgot.verifying": "جارٍ التحقق…",
    "auth.forgot.newPassword": "إنشاء كلمة مرور جديدة",
    "auth.forgot.newPasswordSubtitle":
      "اختر كلمة مرور قوية لم تستخدمها من قبل.",
    "auth.forgot.newPasswordLabel": "كلمة المرور الجديدة",
    "auth.forgot.reset": "إعادة تعيين كلمة المرور",
    "auth.forgot.resetting": "جارٍ إعادة التعيين…",
    "auth.forgot.remembered": "تذكرتها؟",
    "auth.forgot.signIn": "سجّل الدخول بدلًا من ذلك",
    "auth.forgot.useDifferent": "استخدام بريد آخر",
    "auth.forgot.backToCode": "العودة إلى الرمز",
    "auth.forgot.successTitle": "تمت إعادة تعيين كلمة المرور",
    "auth.forgot.successBody":
      "تم تحديث كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.",
    "auth.forgot.goSignIn": "الذهاب إلى تسجيل الدخول",
    "auth.forgot.newCodeSent": "تم إرسال رمز جديد! تحقق من بريدك.",
    "auth.forgot.codeRequired": "يرجى إدخال الرمز المكوّن من 8 أحرف.",

    "legal.templateTitle": "قالب — يلزم مراجعة قانونية",
    "legal.templateNotice":
      "هذه الصفحة قالب عمل. يجب استبدال العناصر النائبة ببيانات الشركة المؤكدة ومراجعتها من قبل محامٍ مؤهل قبل الإطلاق.",
    "legal.translationPending":
      "الترجمة الاحترافية لهذا النص القانوني قيد الإعداد. النسخة الإنجليزية هي المعتمدة.",
    "legal.lastUpdated": "آخر تحديث",
    "legal.onThisPage": "في هذه الصفحة",
    "legal.questions": "أسئلة حول هذه الصفحة؟",
    "legal.contactPlaceholder": "راسلنا على [البريد الإلكتروني للتواصل].",
    "legal.terms.title": "شروط الخدمة",
    "legal.terms.intro":
      "تحكم هذه الشروط استخدامك لمنصة Germany Assist، بما في ذلك السوق ولوحات التحكم والرسائل وميزات الدفع.",
    "legal.privacy.title": "سياسة الخصوصية",
    "legal.privacy.intro":
      "توضح هذه السياسة البيانات الشخصية التي تعالجها Germany Assist، وسبب المعالجة، والحقوق الممنوحة لك بموجب اللائحة الأوروبية العامة لحماية البيانات (GDPR).",
    "legal.imprint.title": "بيانات الناشر",
    "legal.imprint.intro":
      "بيانات تعريف مقدم الخدمة والتواصل المطلوبة بموجب القانون الألماني (Impressum).",
    "legal.backHome": "العودة إلى الرئيسية",
  },
};

const STORAGE_KEY = "ga_language";

const LanguageContext = createContext(null);

function initialLanguage() {
  if (typeof window === "undefined") return "en";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return SUPPORTED_LANGUAGES.some((item) => item.code === stored)
    ? stored
    : "en";
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(initialLanguage);

  const setLanguage = useCallback((code) => {
    if (!SUPPORTED_LANGUAGES.some((item) => item.code === code)) return;
    setLanguageState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Storage can be unavailable in private mode; language still changes.
    }
  }, []);

  useEffect(() => {
    const config =
      SUPPORTED_LANGUAGES.find((item) => item.code === language) ||
      SUPPORTED_LANGUAGES[0];
    document.documentElement.lang = config.code;
    document.documentElement.dir = config.dir;
  }, [language]);

  const value = useMemo(() => {
    const t = (key, fallback) =>
      dictionaries[language]?.[key] ??
      dictionaries.en[key] ??
      fallback ??
      key;
    return { language, setLanguage, t, dir: language === "ar" ? "rtl" : "ltr" };
  }, [language, setLanguage]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}

export function useT() {
  return useLanguage().t;
}
