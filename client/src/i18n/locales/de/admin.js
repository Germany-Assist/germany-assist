const messages = {
  "admin.common.view": "Ansehen",
  "admin.common.edit": "Bearbeiten",
  "admin.common.delete": "Löschen",
  "admin.common.refresh": "Aktualisieren",
  "admin.common.action": "Aktion",
  "admin.common.status": "Status",
  "admin.common.couldNotLoad": "Konnte nicht geladen werden",
  "admin.common.serverError": "Interner Serverfehler.",
  "admin.common.enterReason": "Grund eingeben…",

  "admin.status.all": "Alle",
  "admin.status.active": "Aktiv",
  "admin.status.completed": "Abgeschlossen",
  "admin.status.cancelled": "Storniert",
  "admin.status.archived": "Archiviert",
  "admin.status.pending": "Ausstehend",
  "admin.status.approved": "Freigegeben",
  "admin.status.rejected": "Abgelehnt",
  "admin.status.draft": "Entwurf",
  "admin.status.paused": "Pausiert",
  "admin.status.unverified": "Nicht verifiziert",
  "admin.status.notVerified": "Nicht verifiziert",
  "admin.status.pendingReview": "Prüfung ausstehend",
  "admin.status.unknown": "Unbekannt",

  "admin.general.title": "Admin-Übersicht",
  "admin.general.subtitle":
    "Ein Live-Überblick über Leistungen, Bestellungen, Finanzen und die Freigaben, die auf dein Team warten.",
  "admin.general.loading": "Admin-Übersicht wird geladen",
  "admin.general.loadingSubtitle":
    "Plattformaktivität und Freigaben werden geladen…",
  "admin.general.unavailableTitle": "Übersicht nicht verfügbar",
  "admin.general.unavailableBody":
    "Die Admin-Statistiken konnten nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.",
  "admin.general.partialError":
    "Einige Statistiken konnten nicht geladen werden. Die betroffenen Karten zeigen „—“.",
  "admin.general.overviewAria": "Plattformübersicht",
  "admin.general.servicesHint": "{live} live · {pending} ausstehend",
  "admin.general.orderTotal": "Bestellungen gesamt",
  "admin.general.disputesAwaiting":
    "Streitfälle offen: {count}",
  "admin.general.usersHint": "Admins, Kunden und Dienstleister",
  "admin.general.heldInEscrowAmount": "{amount} in Treuhand",
  "admin.general.pendingDesc":
    "Arbeit, die auf eine Entscheidung der Administration wartet.",
  "admin.general.waiting": "Wartend: {count}",
  "admin.general.allClear": "Alles erledigt",
  "admin.general.noApprovals": "Keine Freigaben offen",
  "admin.general.noApprovalsHint":
    "Neue Leistungsvorschläge und Verifizierungsanfragen erscheinen hier.",
  "admin.general.serviceApprovals": "Leistungsfreigaben",
  "admin.general.serviceApprovalsHint":
    "Neue Leistungen, die auf die Veröffentlichung warten.",
  "admin.general.verificationRequests": "Verifizierungsanfragen",
  "admin.general.verificationRequestsHint":
    "Prüfung von Identität und Kategorie der Dienstleister.",
  "admin.general.platformFinance": "Plattformfinanzen",
  "admin.general.financeUnavailable":
    "Finanzstatistiken sind nicht verfügbar.",
  "admin.general.grossRevenue": "Bruttoumsatz",
  "admin.general.heldInEscrow": "In Treuhand",
  "admin.general.openFinance": "Finanzen öffnen",
  "admin.general.servicesUnavailable":
    "Leistungsstatistiken sind nicht verfügbar.",
  "admin.general.total": "Gesamt",
  "admin.general.live": "Live",
  "admin.general.manageServices": "Leistungen verwalten",
  "admin.general.verificationQueue": "Verifizierungswarteschlange",
  "admin.general.verificationUnavailable":
    "Verifizierungsstatistiken sind nicht verfügbar.",
  "admin.general.pendingVerification":
    "ausstehende Verifizierungsanfrage(n)",
  "admin.general.reviewRequests": "Anfragen prüfen",
  "admin.general.quickActions": "Schnellaktionen",
  "admin.general.manageUsers": "Nutzer verwalten",
  "admin.general.reviewOrders": "Bestellungen prüfen",
  "admin.general.serviceProviders": "Dienstleister",

  "admin.events.create": "Veranstaltung erstellen",
  "admin.events.subtitle":
    "Erstelle und verwalte die kostenlosen, immer aufgezeichneten Sessions für Dienstleister und Kunden.",
  "admin.events.validation.title":
    "Füge einen Veranstaltungstitel hinzu.",
  "admin.events.validation.description":
    "Die Beschreibung muss mindestens 100 Zeichen lang sein.",
  "admin.events.validation.date": "Wähle das Veranstaltungsdatum.",
  "admin.events.validation.startTime": "Wähle die Startzeit.",
  "admin.events.validation.deadline": "Wähle die Anmeldefrist.",
  "admin.events.validation.deadlineAfterDate":
    "Die Frist muss am oder vor dem Veranstaltungsdatum liegen.",
  "admin.events.validation.link":
    "Gib einen gültigen Veranstaltungslink ein (https://…).",
  "admin.events.validation.capacity":
    "Die Teilnehmerzahl muss mindestens 1 betragen.",
  "admin.events.updated": "Veranstaltung aktualisiert.",
  "admin.events.published": "Veranstaltung veröffentlicht.",
  "admin.events.markedCancelled": "Veranstaltung als storniert markiert.",
  "admin.events.markedArchived": "Veranstaltung als archiviert markiert.",
  "admin.events.markedCompleted":
    "Veranstaltung als abgeschlossen markiert.",
  "admin.events.markedActive": "Veranstaltung als aktiv markiert.",
  "admin.events.stats.active": "Aktive Veranstaltungen",
  "admin.events.stats.activeHint": "Anmeldung offen",
  "admin.events.stats.registrations": "Anmeldungen gesamt",
  "admin.events.stats.allTime": "Insgesamt",
  "admin.events.stats.recordings": "Aufzeichnungen verfügbar",
  "admin.events.count": "Veranstaltungen: {count}",
  "admin.events.adminOnly":
    "Nur Admins können Plattform-Veranstaltungen veröffentlichen oder bearbeiten.",
  "admin.events.loading": "Veranstaltungen werden geladen…",
  "admin.events.emptyTitle": "Keine Veranstaltungen in dieser Ansicht",
  "admin.events.emptyText":
    "Veröffentliche eine kostenlose Session für Dienstleister und Kunden.",
  "admin.events.table.event": "Veranstaltung",
  "admin.events.table.dateTime": "Datum & Uhrzeit",
  "admin.events.table.capacity": "Kapazität",
  "admin.events.table.actions": "Aktionen",
  "admin.events.editTitle": "Veranstaltung bearbeiten",
  "admin.events.publishHint":
    "Wird sofort für Dienstleister und Kunden veröffentlicht.",
  "admin.events.fields.title": "Veranstaltungstitel",
  "admin.events.fields.titleHint": "{count}/80 Zeichen",
  "admin.events.fields.titlePlaceholder":
    "z. B. So beantragst du ein deutsches Studentenvisum",
  "admin.events.fields.description": "Beschreibung",
  "admin.events.fields.descriptionHint":
    "{count}/2000 · mindestens 100 Zeichen",
  "admin.events.fields.descriptionPlaceholder":
    "Agenda, Zielgruppe und Ergebnis",
  "admin.events.fields.date": "Datum",
  "admin.events.fields.startTime": "Startzeit",
  "admin.events.fields.timezone": "Zeitzone",
  "admin.events.fields.deadline": "Anmeldefrist",
  "admin.events.fields.capacity": "Max. Teilnehmerzahl",
  "admin.events.fields.pricing": "Preisgestaltung",
  "admin.events.fields.pricingHint":
    "Alle Veranstaltungen sind kostenlos.",
  "admin.events.fields.freeValue": "KOSTENLOS — 0,00 €",
  "admin.events.fields.link": "Veranstaltungslink",
  "admin.events.fields.linkHint":
    "Google-Meet-, Zoom- oder Teams-Link.",
  "admin.events.fields.thumbnail": "Vorschaubild-URL",
  "admin.events.fields.thumbnailHint":
    "Optional · Bild-URL im Format 4:3.",
  "admin.events.fields.notes": "Hinweise für Teilnehmende",
  "admin.events.fields.notesHint": "{count}/500 Zeichen",
  "admin.events.fields.notesPlaceholder":
    "Was Teilnehmende vorbereiten sollten",
  "admin.events.publish": "Veranstaltung veröffentlichen",
  "admin.events.freeBadge": "KOSTENLOS",
  "admin.events.alwaysRecorded": "Immer aufgezeichnet",
  "admin.events.host": "Gastgeber",
  "admin.events.notes": "Hinweise",
  "admin.events.registeredOf": "{registered} / {capacity} angemeldet",
  "admin.events.openLink": "Link öffnen",
  "admin.events.markCompleted": "Als abgeschlossen markieren",
  "admin.events.cancelEvent": "Veranstaltung absagen",
  "admin.events.archive": "Archivieren",
  "admin.events.reactivate": "Reaktivieren",

  "admin.finance.title": "Finanzen",
  "admin.finance.subtitle": "Operatives Hauptbuch & Auszahlungen",
  "admin.finance.table.transaction": "Transaktion",
  "admin.finance.table.netPayout": "Netto-Auszahlung",
  "admin.finance.grossVolume": "Bruttovolumen",
  "admin.finance.grossVolumeHint": "Erzeugter Gesamtumsatz",
  "admin.finance.safetyEscrow": "Sicherheitstreuhand",
  "admin.finance.escrowHint": "Für 7 Tage zurückgehalten",
  "admin.finance.disputed": "Strittig",
  "admin.finance.disputedHint": "Bestellungen in Prüfung",
  "admin.finance.allStatuses": "Alle Status",
  "admin.finance.allTypes": "Alle Typen",
  "admin.finance.oneTime": "Einmalig",
  "admin.finance.timeline": "Zeitplan",
  "admin.finance.onlyDisputed": "Nur strittige",

  "admin.orders.viewService": "Leistung ansehen",
  "admin.orders.viewTimeline": "Zeitplan ansehen",

  "admin.services.title": "Admin-Konsole für Leistungen",
  "admin.services.auditSubtitle": "Leistungen prüfen",
  "admin.services.statusUpdated":
    "Leistungsstatus aktualisiert auf: {status}.",
  "admin.services.updateFailed": "Aktualisierung fehlgeschlagen",
  "admin.services.rejectionHistory": "Ablehnungsverlauf",
  "admin.services.noRejectionReason": "Kein Ablehnungsgrund angegeben.",
  "admin.services.rejectPrompt":
    "Bitte gib einen Grund für die Ablehnung dieser Leistung an.",
  "admin.services.confirmStatus":
    "Möchtest du diese Leistung wirklich auf {status} setzen?",
  "admin.services.confirmApproval": "Freigabe bestätigen",
  "admin.services.rejectService": "Leistung ablehnen",
  "admin.services.table.serviceProvider": "Leistung & Dienstleister",
  "admin.services.table.inventory": "Leistungsdetails",
  "admin.services.untitled": "Unbenannte Leistung",
  "admin.services.unknownProvider": "Unbekannter Dienstleister",
  "admin.services.reason": "Grund: {reason}",
  "admin.services.approve": "Freigeben",
  "admin.services.reject": "Ablehnen",
  "admin.services.history": "Verlauf",
  "admin.services.metrics.total": "Leistungen gesamt",
  "admin.services.metrics.live": "Live-Leistungen",
  "admin.services.searchPlaceholder":
    "Leistungen nach Titel suchen…",
  "admin.services.filters.drafts": "Entwürfe",

  "admin.users.title": "Nutzerregister",
  "admin.users.subtitle":
    "Zugangsdaten & Verifizierungsstatus verwalten",
  "admin.users.table.identity": "Identität",
  "admin.users.table.contact": "Kontakt",
  "admin.users.table.joined": "Beigetreten",
  "admin.users.anonymous": "Anonymer Nutzer",
  "admin.users.noPhone": "Keine Telefonnummer",
  "admin.users.verify": "Verifizieren",
  "admin.users.allUsers": "Alle Nutzer",
  "admin.users.searchPlaceholder": "Nutzer suchen…",

  "admin.verification.title": "Verifizierungszentrum",
  "admin.verification.subtitle":
    "Compliance-Anfragen von Dienstleistern prüfen und verwalten",
  "admin.verification.table.request": "Anfrage",
  "admin.verification.requestTitle": "Anfrage {id}",
  "admin.verification.providerLabel": "Dienstleister: {id}",
  "admin.verification.table.type": "Verifizierungsart",
  "admin.verification.type.identity": "Identität",
  "admin.verification.type.category": "Kategorie",
  "admin.verification.typeWithCategory": "{type} · {category}",
  "admin.verification.table.attachments": "Anhänge",
  "admin.verification.openDocument": "Dokument öffnen",
  "admin.verification.openImage": "Bild öffnen",
  "admin.verification.noAssets": "Keine Dateien",
  "admin.verification.status.reviewRequired": "Prüfung erforderlich",
  "admin.verification.status.adminRequested":
    "Änderungen durch Admin angefordert",
  "admin.verification.notes": "Notizen",
  "admin.verification.noNotes": "Keine Notizen vorhanden",
  "admin.verification.leaveNote": "Notiz hinterlassen",
  "admin.verification.submit": "Absenden",
  "admin.verification.notePlaceholder": "Notiz einreichen",
  "admin.verification.rejectPrompt":
    "Bitte gib einen Grund für die Ablehnung dieser Verifizierungsanfrage an.",
  "admin.verification.confirmRejection": "Ablehnung bestätigen",
  "admin.verification.typeLabel": "Art:",
  "admin.verification.allTypes": "Alle Verifizierungsarten",
  "admin.verification.statusUpdated": "Anfrage aktualisiert: {status}.",

  "admin.provider.newTitle": "Neuer Dienstleister",
  "admin.provider.save": "Profil speichern",
  "admin.provider.companyProfile": "Unternehmensprofil",
  "admin.provider.intro":
    "Diese Informationen werden öffentlich für Nutzer sichtbar. Achte darauf, dass die Angaben die professionelle Identität der Organisation widerspiegeln.",
  "admin.provider.generalIdentity": "Allgemeine Identität",
  "admin.provider.organizationName": "Name der Organisation",
  "admin.provider.namePlaceholder": "Name eingeben…",
  "admin.provider.tagline": "Kurzer Slogan",
  "admin.provider.taglinePlaceholder":
    "Beschreibe kurz die Mission…",
  "admin.provider.description": "Vollständige Beschreibung",
  "admin.provider.descriptionPlaceholder":
    "Erzähle die Geschichte des Unternehmens…",
  "admin.provider.contactDetails": "Kontaktdaten",
  "admin.provider.security": "Sicherheit",
  "admin.provider.disclaimer":
    "Mit dem Speichern dieses Profils gewährst du der Organisation Zugang zum Dienstleister-Dashboard. Stelle sicher, dass alle Zugangsdaten sicher sind.",
  "admin.provider.created": "Dienstleister erfolgreich erstellt.",

  "admin.profile.avatarAlt": "Profilbild",
  "admin.profile.details": "Profildetails",
  "admin.profile.dob": "Geburtsdatum",

  "admin.withdrawals.title": "Auszahlungen",
  "admin.withdrawals.subtitle":
    "Auszahlungsanträge von Anbietern prüfen und Testauszahlungen erfassen",
  "admin.withdrawals.loading": "Auszahlungen werden geladen…",
  "admin.withdrawals.empty": "Keine Auszahlungen in dieser Ansicht",
  "admin.withdrawals.emptyHint":
    "Anträge von Anbietern erscheinen hier, sobald sie verfügbare Guthaben auszahlen lassen.",
  "admin.withdrawals.tableHint":
    "Antrag zuerst genehmigen, dann auszahlen. Beim Bezahlen die Stripe-Test-Referenz erfassen.",
  "admin.withdrawals.provider": "Anbieter",
  "admin.withdrawals.approve": "Genehmigen",
  "admin.withdrawals.markPaid": "Als bezahlt markieren",
  "admin.withdrawals.reject": "Ablehnen",
  "admin.withdrawals.approveTitle": "Auszahlung genehmigen",
  "admin.withdrawals.payTitle": "Auszahlung als bezahlt markieren",
  "admin.withdrawals.rejectTitle": "Auszahlung ablehnen",
  "admin.withdrawals.referenceLabel": "Stripe-Test-Auszahlungsreferenz",
  "admin.withdrawals.referencePlaceholder": "z. B. po_test_…",
  "admin.withdrawals.note": "Admin-Notiz",
  "admin.withdrawals.notePlaceholder":
    "Kontext für Anbieter oder Finanzteam hinzufügen…",
  "admin.withdrawals.approved": "Auszahlung genehmigt.",
  "admin.withdrawals.paid": "Auszahlung als bezahlt markiert.",
  "admin.withdrawals.rejected": "Auszahlung abgelehnt.",
  "admin.withdrawals.actionError": "Die Auszahlung konnte nicht aktualisiert werden.",
  "admin.withdrawals.filter.all": "Alle",
  "admin.withdrawals.filter.requested": "Angefragt",
  "admin.withdrawals.filter.processing": "In Bearbeitung",
  "admin.withdrawals.filter.paid": "Bezahlt",
  "admin.withdrawals.filter.failed": "Fehlgeschlagen",
  "admin.withdrawals.filter.cancelled": "Storniert",

  "admin.disputes.title": "Streitfälle",
  "admin.disputes.subtitle":
    "Käuferansprüche prüfen, Treuhand einfrieren und per Rückerstattung oder Freigabe entscheiden",
  "admin.disputes.empty": "Keine Streitfälle in dieser Ansicht",
  "admin.disputes.emptyHint":
    "Von Kunden eröffnete Streitfälle erscheinen hier zur Prüfung.",
  "admin.disputes.orderLine": "Bestellung #{order} · eröffnet {date}",
  "admin.disputes.providerResponse": "Antwort des Anbieters",
  "admin.disputes.note": "Interne Notiz",
  "admin.disputes.notePlaceholder":
    "Entscheidung für Prüfprotokoll und Anbieter begründen…",
  "admin.disputes.markInReview": "In Prüfung setzen",
  "admin.disputes.resolve": "Entscheiden",
  "admin.disputes.resolveTitle": "Streitfall entscheiden",
  "admin.disputes.resolveWarning":
    "Käufer gewinnt erstattet über Stripe und storniert die Anbieterauszahlung. Anbieter gewinnt gibt die Treuhand frei.",
  "admin.disputes.resolution": "Entscheidung",
  "admin.disputes.buyerWon": "Käufer gewinnt — Käufer erstatten",
  "admin.disputes.providerWon": "Anbieter gewinnt — Treuhand freigeben",
  "admin.disputes.providerWonNeedsDelivery":
    "Die Bestellung wartet nicht auf Abschluss. Der Anbieter muss zuerst liefern, bevor die Treuhand freigegeben werden kann.",
  "admin.disputes.refundedOrderHint":
    "Diese Bestellung wurde bereits erstattet. Schließe den Streitfall als abgebrochen oder erfasse eine manuelle Korrektur.",
  "admin.disputes.notRefundableHint":
    "Für diese Bestellung liegt keine echte Stripe-Testzahlung vor. Erstatte sie manuell, bevor du den Streitfall schließt.",
  "admin.disputes.cancelled": "Abgebrochen — Bestellung unverändert lassen",
  "admin.disputes.confirmResolve": "Entscheidung bestätigen",
  "admin.disputes.reviewing": "Streitfall in Prüfung gesetzt.",
  "admin.disputes.actionError": "Der Streitfall konnte nicht aktualisiert werden.",
  "admin.disputes.resolved": "Streitfall entschieden.",
  "admin.disputes.refundCreated": "Streitfall entschieden und Rückerstattung {id} erstellt.",
  "admin.disputes.resolvedWithWarning":
    "Streitfall entschieden, aber die Stripe-Rückerstattung benötigt Aufmerksamkeit: {warning}",
  "admin.disputes.tab.all": "Alle",
  "admin.disputes.tab.open": "Offen",
  "admin.disputes.tab.in_review": "In Prüfung",
  "admin.disputes.tab.resolved": "Entschieden",
  "admin.verification.type.badge": "Badge",
};

export default messages;
