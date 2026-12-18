const messages = {
  // Role label
  "affiliate.role.affiliate": "Partner",

  // Portal shell / nav
  "affiliate.portal.navAria": "Navigation des Partnerportals",
  "affiliate.nav.overview": "Übersicht",
  "affiliate.nav.referrals": "Empfehlungen",
  "affiliate.nav.commissions": "Provisionen",
  "affiliate.nav.payouts": "Auszahlungen",
  "affiliate.nav.guide": "Anleitung",

  // Referral landing (/r/:code)
  "affiliate.referral.checking": "Dein Empfehlungslink wird geprüft…",
  "affiliate.referral.invalidTitle": "Dieser Empfehlungslink ist ungültig",
  "affiliate.referral.invalidBody":
    "Der Link ist möglicherweise abgelaufen oder deaktiviert. Du kannst trotzdem den Leistungskatalog durchsuchen oder dich anmelden.",
  "affiliate.referral.browseServices": "Leistungen ansehen",
  "affiliate.referral.signIn": "Anmelden",

  // Invite-only affiliate signup (/affiliate-signup/:code)
  "affiliate.signup.checking": "Deine Einladung wird geprüft…",
  "affiliate.signup.invalidTitle": "Diese Einladung ist nicht verfügbar",
  "affiliate.signup.invalidBody":
    "Der Einladungslink ist ungültig, wurde bereits verwendet oder widerrufen. Partnerkonten sind nur auf Einladung verfügbar — kontaktiere das Germany-Assist-Team, wenn du glaubst, dass dies ein Fehler ist.",
  "affiliate.signup.eyebrow": "Partner-Einladung",
  "affiliate.signup.title": "Erstelle dein Partnerkonto",
  "affiliate.signup.subtitle":
    "Du wurdest zum Germany-Assist-Partnerprogramm eingeladen. Verdiene {rate} % an jeder abgeschlossenen Bestellung von Kunden, die sich über deinen persönlichen Link anmelden.",
  "affiliate.signup.firstName": "Vorname",
  "affiliate.signup.lastName": "Nachname",
  "affiliate.signup.email": "E-Mail-Adresse",
  "affiliate.signup.password": "Passwort",
  "affiliate.signup.submit": "Partnerkonto erstellen",
  "affiliate.signup.submitting": "Dein Konto wird erstellt…",
  "affiliate.signup.google": "Mit Google registrieren",
  "affiliate.signup.or": "oder",
  "affiliate.signup.haveAccount": "Hast du schon ein Konto?",
  "affiliate.signup.signIn": "Anmelden",
  "affiliate.signup.errorGeneric":
    "Dein Konto konnte nicht erstellt werden. Prüfe deine Angaben und versuche es erneut.",
  "affiliate.signup.verifyNotice":
    "Dein Konto wurde erstellt. Prüfe dein Postfach, um deine E-Mail-Adresse zu bestätigen, und melde dich dann an, um dein Partner-Dashboard zu öffnen.",
  "affiliate.signup.googleNotice":
    "Dein Partnerkonto ist bereit. Weiter zu deinem Dashboard.",
  "affiliate.signup.continueToDashboard": "Weiter zum Dashboard",
  "affiliate.signup.thresholdNote":
    "Auszahlungen erfolgen monatlich, sobald dein Guthaben €{minimum} erreicht. Darunter wird es automatisch auf den nächsten Monat übertragen.",

  // Portal — overview
  "affiliate.overview.title": "Willkommen zurück, {name}",
  "affiliate.overview.subtitle": "So entwickeln sich deine Empfehlungen.",
  "affiliate.overview.referralCardTitle": "Dein Empfehlungslink",
  "affiliate.overview.referralCardHint":
    "Kunden, die sich über diesen Link anmelden, werden dir lebenslang zugeordnet.",
  "affiliate.overview.copyLink": "Link kopieren",
  "affiliate.overview.copied": "Kopiert",
  "affiliate.overview.statPending": "In Prüfung",
  "affiliate.overview.statPendingHint": "Geschätzt, aus Bestellungen im Prüfzeitraum",
  "affiliate.overview.statPayable": "Auszahlbares Guthaben",
  "affiliate.overview.statPayableHint": "Abgeschlossene Bestellungen, bereit für die nächste Auszahlung",
  "affiliate.overview.statPaid": "Gesamt ausgezahlt",
  "affiliate.overview.statPaidHint": "Alle bisherigen Auszahlungen",
  "affiliate.overview.statReferrals": "Geworbene Kunden",
  "affiliate.overview.statCompletedOrders": "Abgeschlossene Bestellungen",
  "affiliate.overview.statCompletedOrdersHint": "Abgeschlossene Bestellungen deiner Empfehlungen",
  "affiliate.overview.recentTitle": "Letzte Provisionen",
  "affiliate.overview.viewAll": "Alle Provisionen ansehen",
  "affiliate.overview.emptyTitle": "Teile deinen Link und starte",
  "affiliate.overview.emptyBody":
    "Noch keine Empfehlungen. Kopiere deinen persönlichen Link und teile ihn mit Menschen, die nach Deutschland ziehen — du verdienst {rate} % an jeder abgeschlossenen Bestellung.",
  "affiliate.overview.howItWorks": "So funktioniert es",
  "affiliate.overview.step1": "Teile deinen persönlichen Empfehlungslink",
  "affiliate.overview.step2": "Ein Kunde meldet sich über deinen Link an",
  "affiliate.overview.step3": "Du verdienst {rate} %, wenn seine Bestellung abgeschlossen ist",
  "affiliate.overview.thresholdProgress": "{amount} von {minimum} erreicht",
  "affiliate.overview.thresholdHint":
    "Auszahlungen erfolgen in der ersten Woche jedes Monats, sobald dein Guthaben {minimum} erreicht. Bis dahin wird es automatisch übertragen.",

  // Portal — commissions
  "affiliate.commissions.title": "Provisionen",
  "affiliate.commissions.subtitle":
    "Jede abgeschlossene Bestellung deiner geworbenen Kunden bringt dir {rate} %. Kundennamen werden nie angezeigt.",
  "affiliate.commissions.filterAll": "Alle",
  "affiliate.commissions.filterPending": "Ausstehend",
  "affiliate.commissions.filterPayable": "Auszahlbar",
  "affiliate.commissions.filterPaid": "Ausgezahlt",
  "affiliate.commissions.filterClawedBack": "Storniert",
  "affiliate.commissions.colDate": "Datum",
  "affiliate.commissions.colService": "Leistung",
  "affiliate.commissions.colOrderAmount": "Bestellwert",
  "affiliate.commissions.colCommission": "Provision",
  "affiliate.commissions.colStatus": "Status",
  "affiliate.commissions.empty":
    "Keine Provisionen für diesen Filter. Provisionen erscheinen hier, sobald die Bestellung eines geworbenen Kunden abgeschlossen ist.",
  "affiliate.commissions.privacyNote":
    "Aus Datenschutzgründen siehst du nur den Leistungstitel — niemals Kundennamen oder Kontaktdaten.",

  // Portal — referrals (ADR 0018 D1)
  "affiliate.referrals.title": "Deine Empfehlungen",
  "affiliate.referrals.subtitle":
    "Personen, die über deinen Link zu Germany Assist gekommen sind. Namen und Kontaktdaten werden niemals angezeigt.",
  "affiliate.referrals.summarySignups": "Anmeldungen gesamt",
  "affiliate.referrals.summaryOrders": "Bestellungen",
  "affiliate.referrals.summaryCompleted": "Abgeschlossen",
  "affiliate.referrals.summaryConversion": "Conversion-Rate",
  "affiliate.referrals.listTitle": "Empfehlungsaktivität",
  "affiliate.referrals.privacyNote": "Anonym by Design — keine Namen oder E-Mails.",
  "affiliate.referrals.colSignedUp": "Angemeldet",
  "affiliate.referrals.colOrders": "Bestellungen",
  "affiliate.referrals.colCompleted": "Abgeschlossen",
  "affiliate.referrals.colCommission": "Provision",
  "affiliate.referrals.colStatus": "Status",
  "affiliate.referrals.status.active": "Aktiv",
  "affiliate.referrals.status.signed_up": "Angemeldet",
  "affiliate.referrals.emptyTitle": "Noch keine Empfehlungen",
  "affiliate.referrals.emptyBody":
    "Teile deinen Link, um hier deine Empfehlungen zu sehen. Du erhältst eine Benachrichtigung, wenn sich jemand anmeldet.",
  "affiliate.referrals.timeToday": "Heute",
  "affiliate.referrals.timeYesterday": "Gestern",
  "affiliate.referrals.timeDaysAgo": "vor {count} Tagen",
  "affiliate.referrals.timeWeeksAgo": "vor {count} Wochen",
  "affiliate.referrals.timeMonthsAgo": "vor {count} Monaten",
  "affiliate.referrals.timeYearsAgo": "vor {count} Jahren",

  // Portal — payouts
  "affiliate.payouts.title": "Auszahlungen",
  "affiliate.payouts.subtitle":
    "Deine Bankdaten und dein monatlicher Auszahlungsverlauf. Auszahlungen erfolgen automatisch — eine vorzeitige Auszahlung ist nicht möglich.",
  "affiliate.payouts.thresholdTitle": "Auszahlungsschwelle",
  "affiliate.payouts.thresholdBody":
    "Auszahlungen erfolgen in der ersten Woche jedes Monats, sobald dein Guthaben {minimum} erreicht. Bis dahin wird es automatisch von Monat zu Monat übertragen — es geht nichts verloren.",
  "affiliate.payouts.progressLabel": "{amount} von {minimum} erreicht",
  "affiliate.payouts.methodTitle": "Auszahlungsmethode",
  "affiliate.payouts.methodHint":
    "Auszahlungen erfolgen per SEPA-Überweisung. Hinterlege eine SEPA-IBAN, um dein Geld zu erhalten.",
  "affiliate.payouts.bank": "Bankname",
  "affiliate.payouts.iban": "IBAN",
  "affiliate.payouts.holder": "Kontoinhaber",
  "affiliate.payouts.save": "Bankdaten speichern",
  "affiliate.payouts.saving": "Wird gespeichert…",
  "affiliate.payouts.saved": "Bankdaten gespeichert.",
  "affiliate.payouts.sepaNote":
    "In Version 1 werden nur SEPA-IBANs unterstützt. Internationale (SWIFT-)Auszahlungen folgen später.",
  "affiliate.payouts.historyTitle": "Auszahlungsverlauf",
  "affiliate.payouts.colPeriod": "Zeitraum",
  "affiliate.payouts.colAmount": "Betrag",
  "affiliate.payouts.colStatus": "Status",
  "affiliate.payouts.colReference": "Referenz",
  "affiliate.payouts.colDate": "Datum",
  "affiliate.payouts.emptyHistory":
    "Noch keine Auszahlungen. Deine erste Auszahlung erscheint hier, sobald dein Guthaben {minimum} erreicht.",

  // Portal — guide
  "affiliate.guide.title": "Partner-Anleitung",
  "affiliate.guide.subtitle": "So funktioniert das Partnerprogramm — in einfachen Worten.",
  "affiliate.guide.section1Title": "Wie die Zuordnung funktioniert",
  "affiliate.guide.section1Body":
    "Dein persönlicher Link (germany-assist.com/r/<code>) speichert ein 30-Tage-First-Touch-Cookie. Meldet sich ein Kunde darüber an, wird er dir zugeordnet — der erste Link zählt und die Zuordnung wird nie überschrieben. Bestehende Konten werden nicht nachträglich zugeordnet.",
  "affiliate.guide.section2Title": "Wann du verdienst",
  "affiliate.guide.section2Body":
    "Du verdienst {rate} % des gesamten Bestellwerts an jeder abgeschlossenen Bestellung deiner geworbenen Kunden — lebenslang, nicht nur bei der ersten Bestellung. Eine Bestellung ist abgeschlossen, wenn der 14-tägige Prüfzeitraum ohne Streitfall abläuft — derselbe Moment, in dem Anbieter auszahlbar werden.",
  "affiliate.guide.section3Title": "Auszahlungsschwelle und Übertragung",
  "affiliate.guide.section3Body":
    "Es wird kein Geld gesendet, bis dein Guthaben {minimum} erreicht. Unter der Schwelle wird dein Guthaben automatisch von Monat zu Monat übertragen. Sobald die Schwelle erreicht ist, werden Auszahlungen Anfang des Folgemonats gebündelt und nach Genehmigung durch das Admin-Team gesendet.",
  "affiliate.guide.section4Title": "Erstattungen und Rückbuchungen",
  "affiliate.guide.section4Body":
    "Wird eine Bestellung erstattet, nachdem deine Provision erstellt wurde, wird die Provision zurückgebucht und in deiner Provisionsliste als „Storniert“ angezeigt.",
  "affiliate.guide.section5Title": "Bankdaten und SEPA",
  "affiliate.guide.section5Body":
    "Auszahlungen erfordern eine SEPA-IBAN. Partner außerhalb der SEPA-Zone können in Version 1 keine Auszahlungen erhalten; internationale Überweisungen sind als Folgefunktion geplant. Deine Bankdaten sind nur für dich und Plattform-Admins sichtbar.",
  "affiliate.guide.section6Title": "Empfehlungen und Benachrichtigungen",
  "affiliate.guide.section6Body":
    "Die Empfehlungen-Seite zeigt alle, die sich über deinen Link angemeldet haben — Anmeldezeitpunkt, Bestellungen und verdiente Provision. Namen und Kontaktdaten werden niemals angezeigt. Du erhältst eine E-Mail und In-App-Benachrichtigung, wenn sich jemand über deinen Link anmeldet. Wenn du deinen Link in sozialen Medien teilst, wird ein professionelles Germany-Assist-Vorschaubild angezeigt.",

  // Status badges
  "affiliate.status.pending": "Ausstehend",
  "affiliate.status.payable": "Auszahlbar",
  "affiliate.status.paid": "Ausgezahlt",
  "affiliate.status.clawed_back": "Storniert",
  "affiliate.status.active": "Aktiv",
  "affiliate.status.suspended": "Pausiert",
  "affiliate.status.terminated": "Beendet",
  "affiliate.status.skipped": "Zurückgehalten",
  "affiliate.status.failed": "Fehlgeschlagen",
  "affiliate.status.processing": "In Bearbeitung",
  "affiliate.status.revoked": "Widerrufen",
  "affiliate.status.accepted": "Angenommen",

  // Admin — /dashboard/affiliates
  "affiliate.admin.title": "Partner",
  "affiliate.admin.subtitle":
    "Eingeladene Empfehlungspartner, ihre Provisionen und monatlichen Auszahlungschargen.",
  "affiliate.admin.tabAffiliates": "Partner",
  "affiliate.admin.tabBatches": "Auszahlungschargen",
  "affiliate.admin.tabInvites": "Einladungslinks",
  "affiliate.admin.colName": "Name",
  "affiliate.admin.colEmail": "E-Mail",
  "affiliate.admin.colReferralCode": "Empfehlungscode",
  "affiliate.admin.colStatus": "Status",
  "affiliate.admin.colReferrals": "Empfehlungen",
  "affiliate.admin.colLifetime": "Provisionen gesamt",
  "affiliate.admin.colBalance": "Auszahlbares Guthaben",
  "affiliate.admin.colRate": "Satz",
  "affiliate.admin.colPeriod": "Zeitraum",
  "affiliate.admin.colAmount": "Betrag",
  "affiliate.admin.colReference": "Referenz",
  "affiliate.admin.colAffiliate": "Partner",
  "affiliate.admin.colDate": "Datum",
  "affiliate.admin.colCode": "Einladungscode",
  "affiliate.admin.colCreated": "Erstellt",
  "affiliate.admin.filterAll": "Alle",
  "affiliate.admin.filterActive": "Aktiv",
  "affiliate.admin.filterSuspended": "Pausiert",
  "affiliate.admin.filterTerminated": "Beendet",
  "affiliate.admin.emptyAffiliates":
    "Noch keine Partner. Erstelle einen Einladungslink, um den ersten hinzuzufügen.",
  "affiliate.admin.emptyBatches":
    "Noch keine Auszahlungschargen. Chargen werden automatisch am 1. jedes Monats erstellt.",
  "affiliate.admin.emptyInvites": "Noch keine Einladungslinks.",
  "affiliate.admin.detailTitle": "Partner-Details",
  "affiliate.admin.referralsTitle": "Geworbene Kunden",
  "affiliate.admin.commissionsTitle": "Provisionsverlauf",
  "affiliate.admin.batchesTitle": "Auszahlungschargen",
  "affiliate.admin.payoutMethodTitle": "Auszahlungsmethode",
  "affiliate.admin.noPayoutMethod": "Keine Bankdaten hinterlegt.",
  "affiliate.admin.actionSuspend": "Pausieren",
  "affiliate.admin.actionReactivate": "Reaktivieren",
  "affiliate.admin.actionTerminate": "Beenden",
  "affiliate.admin.statusUpdated": "Partnerstatus aktualisiert.",
  "affiliate.admin.markPaid": "Als bezahlt markieren",
  "affiliate.admin.markFailed": "Als fehlgeschlagen markieren",
  "affiliate.admin.reference": "Überweisungsreferenz",
  "affiliate.admin.referenceRequired": "Eine Überweisungsreferenz ist erforderlich.",
  "affiliate.admin.adminNote": "Admin-Notiz",
  "affiliate.admin.noteRequired":
    "Eine Notiz ist erforderlich, wenn eine Auszahlung als fehlgeschlagen markiert wird.",
  "affiliate.admin.batchUpdated": "Auszahlungscharge aktualisiert.",
  "affiliate.admin.inviteTitle": "Einladungslink erstellen",
  "affiliate.admin.inviteHint":
    "Einladungslinks sind der einzige Weg, ein Partnerkonto zu erstellen. Das Programm wird nicht öffentlich beworben.",
  "affiliate.admin.inviteEmail": "E-Mail (optional — gezielte Einladung)",
  "affiliate.admin.inviteRate": "Provisionssatz-Überschreibung (Standard 1 %)",
  "affiliate.admin.inviteGenerate": "Einladung erstellen",
  "affiliate.admin.inviteGenerating": "Wird erstellt…",
  "affiliate.admin.inviteCreated": "Einladungslink erstellt.",
  "affiliate.admin.inviteCopy": "Anmeldelink kopieren",
  "affiliate.admin.inviteCopied": "Kopiert",
  "affiliate.admin.inviteRevoke": "Widerrufen",
  "affiliate.admin.inviteRevoked": "Einladung widerrufen.",
  "affiliate.admin.superOnlyNote":
    "Einladungslinks und Partnerstatus-Änderungen sind auf Super-Admins beschränkt.",
  "affiliate.admin.closeDetail": "Details schließen",
};

export default messages;
