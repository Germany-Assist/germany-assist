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
    "Erstelle und verwalte die kostenlosen Live-Sitzungen für Anbieter und Kunden.",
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
    "Die Teilnehmerzahl muss eine ganze Zahl zwischen 1 und 500 sein.",
  "admin.events.validation.thumbnail":
    "Lade ein JPG-, PNG- oder WebP-Bild hoch (max. 5 MB).",
  "admin.events.validation.recording":
    "Der Aufnahmelink muss eine gültige http://- oder https://-URL sein.",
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
  "admin.events.stats.recordings": "Abgeschlossene Sitzungen",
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
    "Zoom-, Teams- oder anderer Sitzungslink.",
  "admin.events.fields.thumbnail": "Veranstaltungsbild",
  "admin.events.fields.thumbnailHint":
    "Optional · lade ein JPG-, PNG- oder WebP-Bild hoch (max. 5 MB, 4:3 wirkt am besten).",
  "admin.events.fields.notes": "Hinweise für Teilnehmende",
  "admin.events.fields.notesHint": "{count}/500 Zeichen",
  "admin.events.fields.recordingUrl": "Aufnahme-URL",
  "admin.events.fields.recordingUrlHint":
    "Optional · veröffentliche die Aufnahme der Session für Teilnehmende nach dem Ende.",
  "admin.events.fields.notesPlaceholder":
    "Was Teilnehmende vorbereiten sollten",
  "admin.events.publish": "Veranstaltung veröffentlichen",
  "admin.events.freeBadge": "KOSTENLOS",
  "admin.events.alwaysRecorded": "Aufzeichnung inklusive",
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
  "admin.orders.subtitle":
    "Alle Bestellungen, Käufer, Anbieter und Streitfallstatus der Plattform.",
  "admin.orders.type": "Bestelltyp",
  "admin.orders.count": "{count} Bestellung(en)",
  "admin.orders.clearFilters": "Filter zurücksetzen",
  "admin.orders.emptyTitle": "Keine Bestellungen für diese Ansicht",
  "admin.orders.emptyDescription":
    "Passe Status-, Typ- oder Streitfallfilter an, um mehr Bestellungen zu sehen.",
  "admin.orders.table.order": "Bestellung",
  "admin.orders.table.service": "Leistung",
  "admin.orders.table.buyer": "Käufer",
  "admin.orders.table.amount": "Betrag",
  "admin.orders.table.dispute": "Streitfall",
  "admin.orders.untitled": "Unbenannte Leistung",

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
  "admin.services.pause": "Pausieren",
  "admin.services.resume": "Fortsetzen",
  "admin.services.confirmPause": "Pause bestätigen",
  "admin.services.confirmResume": "Fortsetzen bestätigen",
  "admin.services.restored": "Leistung wiederhergestellt.",
  "admin.services.restore": "Wiederherstellen",
  "admin.services.restorePrompt":
    "Diese archivierte Leistung wiederherstellen, damit sie Kunden wieder zur Verfügung steht?",
  "admin.services.metrics.total": "Leistungen gesamt",
  "admin.services.metrics.live": "Live-Leistungen",
  "admin.services.searchPlaceholder":
    "Leistungen nach Titel suchen…",
  "admin.services.filters.drafts": "Entwürfe",

  "admin.serviceReview.eyebrow": "Leistung im Überblick",
  "admin.serviceReview.title": "Bewertungskennzahlen & Streitfall-Historie",
  "admin.serviceReview.subtitle":
    "Aktuelle Bewertungsaktivität für diese Leistung und die bisherige Bilanz des Dienstleisters.",
  "admin.serviceReview.unavailableTitle":
    "Bewertungskennzahlen nicht verfügbar",
  "admin.serviceReview.unavailableDescription":
    "Diese Profilantwort enthielt keine Bewertungskennzahlen. Lade die Seite neu oder versuche es später erneut.",
  "admin.serviceReview.serviceEyebrow": "Diese Leistung",
  "admin.serviceReview.cumulativeTitle":
    "Kumulierte Bewertungen im Zeitverlauf",
  "admin.serviceReview.cumulativeDescription":
    "Bewertungen für diese Leistung, nach Datum aufsummiert.",
  "admin.serviceReview.cumulativeLabel": "Kumulierte Bewertungen",
  "admin.serviceReview.periodLabel": "Zeitraum",
  "admin.serviceReview.period.30d": "30 Tage",
  "admin.serviceReview.period.90d": "90 Tage",
  "admin.serviceReview.period.12m": "12 Monate",
  "admin.serviceReview.period.all": "Gesamt",
  "admin.serviceReview.serviceTotalLabel": "Bewertungen der Leistung",
  "admin.serviceReview.averageRatingLabel": "Ø-Bewertung",
  "admin.serviceReview.windowReviews": "{count} in {period}",
  "admin.serviceReview.cumulativeBaseline":
    "Enthält {count} frühere Bewertung(en) vor diesem Zeitraum.",
  "admin.serviceReview.noReviewsTitle": "Noch keine Bewertungen",
  "admin.serviceReview.noReviewsDescription":
    "Diese Leistung hat noch keine Bewertungen erhalten.",
  "admin.serviceReview.pendingNoReviewsTitle":
    "Keine Bewertungen während der Prüfung",
  "admin.serviceReview.pendingNoReviewsDescription":
    "Diese Leistung wartet noch auf die Freigabe, daher können Kunden sie noch nicht buchen oder bewerten. Die Gesamtwerte und die Streitfall-Historie des Dienstleisters auf dieser Seite umfassen weiterhin seine anderen Leistungen.",
  "admin.serviceReview.chartAria":
    "Kumulierte Bewertungsanzahl für {service} im ausgewählten Zeitraum",
  "admin.serviceReview.dataTableSummary":
    "Bewertungsverlauf als Daten anzeigen",
  "admin.serviceReview.dataTableDate": "Datum",
  "admin.serviceReview.dataTableCount": "Neu",
  "admin.serviceReview.dataTableCumulative": "Kumuliert",
  "admin.serviceReview.baselineRow": "Start ({date})",
  "admin.serviceReview.providerEyebrow": "Dienstleister-Bilanz",
  "admin.serviceReview.providerTitle": "Gesamtwerte des Dienstleisters",
  "admin.serviceReview.providerTotalReviews":
    "Bewertungen aller Kategorien",
  "admin.serviceReview.approvedServices": "Freigegebene Leistungen",
  "admin.serviceReview.totalDisputes": "Streitfälle",
  "admin.serviceReview.categoriesTitle": "Bewertungen nach Kategorie",
  "admin.serviceReview.categoriesDescription":
    "Alle Bewertungen der Leistungen dieses Dienstleisters, nach Kategorie gruppiert.",
  "admin.serviceReview.currentCategory": "Aktuell",
  "admin.serviceReview.categoryCount": "{count} Bewertung(en)",
  "admin.serviceReview.noCategories":
    "Noch keine Kategorien für diesen Dienstleister.",
  "admin.serviceReview.disputesEyebrow": "Eskalation",
  "admin.serviceReview.disputesTitle": "Streitfall-Historie",
  "admin.serviceReview.disputesDescription":
    "Von Kunden gegen diesen Dienstleister eröffnete Streitfälle, neueste zuerst.",
  "admin.serviceReview.disputeCount": "{count} Streitfall/Streitfälle",
  "admin.serviceReview.disputesEmptyTitle": "Keine Streitfälle erfasst",
  "admin.serviceReview.disputesEmptyDescription":
    "Gegen diesen Dienstleister wurden keine Kundenstreitfälle eröffnet.",
  "admin.serviceReview.disputesCapped":
    "Es werden die {shown} neuesten von {total} Streitfällen angezeigt.",
  "admin.serviceReview.disputeService": "Leistung: {service}",
  "admin.serviceReview.disputeClient": "Kunde: {client}",
  "admin.serviceReview.disputeOrder": "Bestellung #{order}",
  "admin.serviceReview.untitledService": "Leistung ohne Titel",
  "admin.serviceReview.disputeNoDescription":
    "Keine Beschreibung angegeben.",
  "admin.serviceReview.disputeResolutionNote": "Lösungsnotiz: {note}",
  "admin.serviceReview.disputeResolved": "Gelöst am {date}",
  "admin.serviceReview.providerLinkHint":
    "öffnet das öffentliche Dienstleisterprofil in einem neuen Tab",

  "admin.users.title": "Nutzerregister",
  "admin.users.subtitle":
    "Zugangsdaten & Verifizierungsstatus verwalten",
  "admin.users.table.identity": "Identität",
  "admin.users.table.providerType": "Dienstleistertyp",
  "admin.users.table.contact": "Kontakt",
  "admin.users.table.joined": "Beigetreten",
  "admin.users.anonymous": "Anonymer Nutzer",
  "admin.users.noPhone": "Keine Telefonnummer",
  "admin.users.verify": "Verifizieren",
  "admin.users.allUsers": "Alle Nutzer",
  "admin.users.searchPlaceholder": "Nutzer suchen…",
  "admin.users.loadError": "Nutzer konnten nicht geladen werden.",
  "admin.users.verifiedNotice": "{name} ist jetzt verifiziert.",
  "admin.users.verifyError": "Das Konto konnte nicht verifiziert werden.",
  "admin.users.detailsTitle": "Nutzerdetails",
  "admin.users.identityVerified": "Identität verifiziert",
  "admin.users.role": "Rolle",
  "admin.users.providerType.freelancer": "Freiberuflicher Dienstleister",
  "admin.users.providerType.company": "Dienstleister (Unternehmen)",
  "admin.users.providerType.school": "Dienstleister (Schule)",

  "admin.createAdmin.title": "Neuen Admin erstellen",
  "admin.createAdmin.subtitle":
    "Lege ein Admin-Konto an, das Dienste, Nutzer, Bestellungen, Streitfälle und Auszahlungen prüfen kann.",
  "admin.createAdmin.formTitle": "Kontodaten des Admins",
  "admin.createAdmin.formHint":
    "Der Admin meldet sich mit dieser E-Mail und diesem Passwort an. Eine Bestätigungs-E-Mail wird sofort gesendet.",
  "admin.createAdmin.phoneHint": "Optionale Kontaktnummer für den Admin-Datensatz.",
  "admin.createAdmin.passwordHint":
    "Mindestens 8 Zeichen mit Großbuchstabe, Kleinbuchstabe, Zahl und Sonderzeichen.",
  "admin.createAdmin.submit": "Admin erstellen",
  "admin.createAdmin.success": "Admin-Konto für {email} erstellt.",
  "admin.createAdmin.successHint":
    "Teile das Passwort sicher. Der Admin muss seine E-Mail bestätigen, bevor die Dashboard-APIs das Konto freischalten.",
  "admin.createAdmin.backToUsers": "Zurück zu den Nutzern",
  "admin.createAdmin.createAnother": "Weiteren Admin erstellen",
  "admin.createAdmin.securityNote":
    "Nur Super-Admins können Admin-Konten erstellen. Admins können keine weiteren Admins erstellen.",
  "admin.createAdmin.errorTitle": "Admin konnte nicht erstellt werden",
  "admin.createAdmin.error": "Das Admin-Konto konnte nicht erstellt werden.",
  "admin.createAdmin.validation.firstName":
    "Gib einen Vornamen mit mindestens 2 Zeichen ein.",
  "admin.createAdmin.validation.lastName":
    "Gib einen Nachnamen mit mindestens 2 Zeichen ein.",
  "admin.createAdmin.validation.email": "Gib eine gültige E-Mail-Adresse ein.",
  "admin.createAdmin.validation.passwordLength":
    "Das Passwort muss mindestens 8 Zeichen lang sein.",
  "admin.createAdmin.validation.passwordStrength":
    "Das Passwort braucht Groß- und Kleinbuchstaben, eine Zahl und ein Sonderzeichen.",

  "admin.providers.subtitle":
    "Alle Dienstleisterprofile der Plattform mit Verifizierungsstatus und öffentlichem Profil.",
  "admin.providers.new": "Neuer Dienstleister",
  "admin.providers.searchPlaceholder":
    "Dienstleister nach Name, Typ oder Ort suchen…",
  "admin.providers.filterLabel": "Dienstleister nach Verifizierung filtern",
  "admin.providers.filter.all": "Alle Dienstleister",
  "admin.providers.filter.verified": "Verifiziert",
  "admin.providers.filter.unverified": "Unverifiziert",
  "admin.providers.emptyTitle": "Keine Dienstleister passen zur Suche",
  "admin.providers.emptyDescription":
    "Passe Suche oder Filter an oder erstelle einen neuen Dienstleister.",
  "admin.providers.table.provider": "Dienstleister",
  "admin.providers.table.type": "Typ",
  "admin.providers.table.location": "Ort",
  "admin.providers.table.rating": "Bewertung",
  "admin.providers.deleted": "{name} wurde gelöscht.",
  "admin.providers.deleteError": "Der Dienstleister konnte nicht gelöscht werden.",
  "admin.providers.deleteTitle": "Dienstleister löschen",
  "admin.providers.deleteWarning":
    "{name} löschen? Das Profil wird aus dem öffentlichen Katalog und den Admin-Listen entfernt.",
  "admin.providers.confirmDelete": "Dienstleister löschen",
  "admin.providers.count": "{shown} von {total} Dienstleistern angezeigt",

  "admin.verification.title": "Verifizierungszentrum",
  "admin.verification.subtitle":
    "Compliance-Anfragen von Dienstleistern prüfen und verwalten",
  "admin.verification.table.request": "Anfrage",
  "admin.verification.requestTitle": "Anfrage {id}",
  "admin.verification.providerLabel": "Dienstleister: {id}",
  "admin.verification.unknownSubmitter": "Unbekannter Absender",
  "admin.verification.viewProfile": "Profil ansehen",
  "admin.verification.downloadDocument": "Dokument herunterladen",
  "admin.verification.downloadFailed": "Das Dokument konnte nicht heruntergeladen werden.",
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
  "admin.verification.statusFilter": "Verifizierungsstatus",
  "admin.verification.empty": "Keine Anfragen mit diesem Status.",
  "admin.verification.statusUpdated": "Anfrage aktualisiert: {status}.",
  "admin.verification.identityApprovalRequired":
    "Genehmige zuerst die Identitätsverifizierung des Dienstleisters.",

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
  "admin.provider.validation.name":
    "Gib einen Organisationsnamen mit mindestens 3 Zeichen ein.",
  "admin.provider.validation.email": "Gib eine gültige E-Mail-Adresse ein.",
  "admin.provider.validation.passwordLength":
    "Das Passwort muss mindestens 8 Zeichen lang sein.",
  "admin.provider.validation.passwordStrength":
    "Das Passwort braucht Groß- und Kleinbuchstaben, eine Zahl und ein Sonderzeichen.",

  "admin.profile.avatarAlt": "Profilbild",
  "admin.profile.details": "Profildetails",
  "admin.profile.dob": "Geburtsdatum",
  "admin.profile.changeAvatar": "Profilbild ändern",
  "admin.profile.imageUpdated": "Profilbild aktualisiert.",
  "admin.profile.imageUploadError": "Das Profilbild konnte nicht hochgeladen werden.",
  "admin.profile.imageTypeError": "Wähle eine Bilddatei.",
  "admin.profile.imageSizeError": "Das Bild darf höchstens 5 MB groß sein.",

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
  "admin.docs.eyebrow": "Super-Admin",
  "admin.docs.title": "Admin-Abläufe",
  "admin.docs.summary":
    "Jede Entscheidung, die dieses Dashboard dir übergibt, als Runbook: was du öffnest, was du prüfst und was sich ändert, wenn du den Knopf drückst.",
  "admin.docs.scope": "Dashboard-Aktionen",
  "admin.docs.group.start": "Hier starten",
  "admin.docs.group.people": "Personen",
  "admin.docs.group.marketplace": "Marktplatz",
  "admin.docs.group.money": "Finanzen",

  "admin.docs.overview.title": "Beginne mit der Übersicht",
  "admin.docs.overview.summary":
    "Die Startseite zeigt, was eine Entscheidung braucht, bevor du einen anderen Tab öffnest.",
  "admin.docs.overview.s1Title": "Arbeite die Freigabeliste ab.",
  "admin.docs.overview.s1Text":
    "Ausstehende Leistungsfreigaben und Verifizierungsanfragen stehen im Aktionsbereich. Wähle einen Eintrag, um direkt zur passenden Warteschlange zu springen.",
  "admin.docs.overview.s2Title": "Lies die vier Kennzahlen.",
  "admin.docs.overview.s2Text":
    "Leistungen, Bestellungen, Nutzer und Plattformfinanzen zeigen Live-Werte. Jede Karte öffnet den Bereich dahinter.",
  "admin.docs.overview.s3Title": "Lass die Liste auf null.",
  "admin.docs.overview.s3Text":
    "Wenn dort „Alles erledigt“ steht, wartet nichts auf eine Admin-Entscheidung. Auszahlungen und Streitfälle liegen in der letzten Seitengruppe.",
  "admin.docs.overview.s4Title": "Öffne das Kontomenü über dein Profilbild.",
  "admin.docs.overview.s4Text":
    "Wähle das Profilbild in der oberen Leiste des Dashboards oder im Header der Hauptseite, um dasselbe Kontomenü wie alle Rollen zu öffnen. Es führt zu Profil, Dashboard und Startseite und enthält Abmelden.",
  "admin.docs.overview.note":
    "Die Glocke oben sammelt dieselben Freigabe-Links, du kannst also auch von einer Benachrichtigung aus starten.",

  "admin.docs.users.title": "Konto finden und verifizieren",
  "admin.docs.users.summary":
    "Durchsuche das Register, filtere nach Verifizierungsstatus und prüfe, wer hinter dem Konto steht.",
  "admin.docs.users.s1Title": "Suche, bevor du handelst.",
  "admin.docs.users.s1Text":
    "Gib Name oder E-Mail in Nutzer suchen ein und grenze mit Alle Nutzer, Nicht verifiziert oder Verifiziert ein.",
  "admin.docs.users.s2Title": "Lies die ganze Zeile.",
  "admin.docs.users.s2Text":
    "Identität, Dienstleistertyp, Kontaktdaten, Beitrittsdatum und Verifizierungsstatus stehen in einer Zeile. Dienstleisterkonten sind als Freiberuflich, Unternehmen oder Schule gekennzeichnet; Ansehen öffnet die vollständigen Kontodetails mit Rolle, Telefonnummer und Verifizierungsstatus.",
  "admin.docs.users.s3Title": "Verifiziere das Konto.",
  "admin.docs.users.s3Text":
    "Wähle Verifizieren bei einer nicht verifizierten Zeile. Die Prüfung wird sofort gesetzt – stelle sicher, dass du die richtige Person erwischt hast.",
  "admin.docs.users.s4Title": "Admin-Konto erstellen.",
  "admin.docs.users.s4Text":
    "Super-Admins können Neuen Admin erstellen öffnen und Name, E-Mail, optionale Telefonnummer und ein starkes Passwort eingeben. Der neue Admin erhält eine Bestätigungs-E-Mail; normale Admins können keine Admin-Konten erstellen.",
  "admin.docs.users.note":
    "Das markiert das Konto als verifiziert. Dokumente von Dienstleistern prüfst du separat unter Verifizierungsanfragen.",

  "admin.docs.providers.title": "Dienstleister anlegen",
  "admin.docs.providers.summary":
    "Richte die Organisation und ihren ersten Zugang ein und übergib dann die Zugangsdaten.",
  "admin.docs.providers.s1Title": "Öffne das Formular.",
  "admin.docs.providers.s1Text":
    "Öffne in der Seitenleiste Dienstleister und dann Neuer Dienstleister.",
  "admin.docs.providers.s2Title": "Beschreibe die Organisation.",
  "admin.docs.providers.s2Text":
    "Trage Organisationsname, kurzen Slogan und die vollständige Beschreibung ein, die im öffentlichen Profil erscheint.",
  "admin.docs.providers.s3Title": "Lege den ersten Zugang an.",
  "admin.docs.providers.s3Text":
    "Gib Kontakt-E-Mail, Telefonnummer und ein Passwort für die erste Anmeldung des Dienstleisters ein.",
  "admin.docs.providers.s4Title": "Speichern und übergeben.",
  "admin.docs.providers.s4Text":
    "Wähle Profil speichern. Das neue Konto kann sich mit diesen Zugangsdaten im Dienstleister-Dashboard anmelden.",
  "admin.docs.providers.note":
    "Das Formular öffnet leer. In der Liste Dienstleister kannst du suchen, nach Verifizierungsstatus filtern, das öffentliche Profil öffnen oder einen Dienstleister löschen. Öffnest du ein Dienstleisterprofil als Admin oder Super-Admin, siehst du die private E-Mail-Adresse und Telefonnummer; Besucher und Kunden sehen sie nie.",

  "admin.docs.verification.title": "Verifizierungsanfragen prüfen",
  "admin.docs.verification.summary":
    "Prüfe die Dokumente hinter Identitäts-, Kategorie- und Badge-Anfragen und halte die Entscheidung fest.",
  "admin.docs.verification.s1Title": "Filtere die Warteschlange.",
  "admin.docs.verification.s1Text":
    "Öffne Verifizierungsanfragen und wechsle über die Status-Tabs – Ausstehend öffnet zuerst – zwischen Ausstehend, Freigegeben, Änderungen durch Admin angefordert und Abgelehnt. Wähle zusätzlich den Verifizierungstyp (Identität, Kategorie oder altes Badge), um die Liste einzugrenzen.",
  "admin.docs.verification.s2Title": "Öffne jeden Anhang.",
  "admin.docs.verification.s2Text":
    "Die Spalte Anfrage nennt das Konto, das die Anfrage gestellt hat; Profil ansehen öffnet die öffentliche Dienstleisterseite. Wähle einen Anhang, um ihn herunterzuladen, und gib nur frei, was du sehen und dem Dienstleister zuordnen kannst.",
  "admin.docs.verification.s3Title": "Entscheide oder fordere Änderungen an.",
  "admin.docs.verification.s3Text":
    "Freigeben akzeptiert die Anfrage. Ablehnen verlangt einen Grund. Notiz hinterlassen setzt „Änderungen angefordert“, damit der Dienstleister erneut einreichen kann. Eine Kategorieanfrage kann erst freigegeben werden, nachdem die Identitätsverifizierung des Dienstleisters freigegeben ist; bis dahin bleibt die Schaltfläche Freigeben deaktiviert und erklärt dies. Jede Entscheidung löst eine In-App-Benachrichtigung und eine E-Mail mit Status und Notiz an den Einreichenden aus.",
  "admin.docs.verification.note":
    "Schreibe Notizen für den Dienstleister: Entscheidung und Notiz erscheinen in seinem Verifizierungszentrum sowie in der E-Mail und der In-App-Benachrichtigung, die er erhält.",

  "admin.docs.services.title": "Leistung freigeben oder ablehnen",
  "admin.docs.services.summary":
    "Jede Leistung eines Dienstleisters läuft durch diese Warteschlange, bevor Kunden sie sehen. Das Admin-Profil zeigt außerdem Bewertungskennzahlen und die Streitfall-Historie.",
  "admin.docs.services.s1Title": "Finde die Leistung.",
  "admin.docs.services.s1Text":
    "Filtere Leistung nach Ausstehend oder suche nach Titel, wenn die Liste lang ist.",
  "admin.docs.services.s2Title": "Prüfe vor der Entscheidung.",
  "admin.docs.services.s2Text":
    "Wähle Ansehen, um das Admin-Profil mit Dienstleister, Preis, Beschreibung und Medien zu öffnen. Der Name des Dienstleisters öffnet dessen öffentliches Profil in einem neuen Tab. Freigeben, Ablehnen, Pausieren, Fortsetzen und Wiederherstellen kannst du direkt im Prüfbereich dieser Seite oder über die Aktionen in der Liste.",
  "admin.docs.services.s3Title": "Gib sie frei.",
  "admin.docs.services.s3Text":
    "Wähle Freigeben und dann Freigabe bestätigen. Die Leistung wird nur für Kunden sichtbar, wenn sie ein Titelbild und einen klaren Titel sowie eine klare Beschreibung ohne Platzhaltertext hat; andernfalls wird die Freigabe abgelehnt und der Dialog nennt, was der Dienstleister korrigieren muss.",
  "admin.docs.services.s4Title": "Oder lehne sie mit Grund ab.",
  "admin.docs.services.s4Text":
    "Wähle Ablehnen und schreibe, was der Dienstleister korrigieren muss. Der Grund bleibt unter Verlauf für die nächste Prüfung.",
  "admin.docs.services.s5Title": "Pausieren, fortsetzen oder wiederherstellen.",
  "admin.docs.services.s5Text":
    "Pausieren verbirgt eine freigegebene Leistung vor Kunden, ohne sie zu löschen; Fortsetzen macht sie wieder live. Archivierte Leistungen lassen sich im selben Aktionsmenü wiederherstellen.",
  "admin.docs.services.s6Title": "Prüfe die Bewertungssignale vor der Entscheidung.",
  "admin.docs.services.s6Text":
    "Bewertungskennzahlen & Streitfall-Historie zeigen die kumulierten Bewertungen dieser Leistung mit Zeitraumwahl 30 Tage / 90 Tage / 12 Monate / Gesamt, die Bewertungen des Dienstleisters je Kategorie mit Markierung der aktuellen Kategorie, alle Bewertungen über alle Kategorien, freigegebene Leistungen, die Zahl der Streitfälle und die neuesten Streitfall-Datensätze. Ausstehende Leistungen zeigen in den Leistungskennzahlen keinen Bewertungszähler; eine ausstehende Leistung ohne Bewertungen zeigt eine leere Bewertungs-Zeitleiste statt 0 Bewertungen.",
  "admin.docs.services.note":
    "Entwürfe sind nicht in der Freigabeliste; nur eingereichte Leistungen warten auf eine Entscheidung.",

  "admin.docs.orders.title": "Bestellung prüfen",
  "admin.docs.orders.summary":
    "Die Bestelltabelle zeigt, was gekauft wurde, von wem und zu welchem Ablauf sie gehört.",
  "admin.docs.orders.s1Title": "Sortiere die Tabelle.",
  "admin.docs.orders.s1Text":
    "Wähle eine Spaltenüberschrift zum Sortieren. Die Zeile zeigt Leistung, Käufer, Dienstleister, Betrag, Status und, solange die Arbeit läuft, die Bestellfrist.",
  "admin.docs.orders.s2Title": "Öffne den Kontext.",
  "admin.docs.orders.s2Text":
    "Nutze das Zeilenmenü, um Leistung ansehen oder Zeitplan ansehen in einem neuen Tab zu öffnen.",
  "admin.docs.orders.s3Title": "Geld bewegst du woanders.",
  "admin.docs.orders.s3Text":
    "Rückerstattungen und Treuhand entscheidest du unter Streitfälle. Auszahlungen an Dienstleister laufen über Auszahlungen.",
  "admin.docs.orders.s4Title": "Liste filtern.",
  "admin.docs.orders.s4Text": "Schränke die Tabelle nach Status, Bestelltyp oder Nur strittig ein, oder öffne Bestellung ansehen auf einer Streitfall-Karte, um nur diese Bestellung zu laden. Zeitleisten zeigen Zeitleiste ansehen neben Leistung ansehen; einmalige Bestellungen öffnen nur die Leistung.",
  "admin.docs.events.title": "Plattform-Event veröffentlichen",
  "admin.docs.events.summary":
    "Events sind kostenlose, aufgezeichnete Sessions für Kunden und Dienstleister.",
  "admin.docs.events.s1Title": "Lege die Session an.",
  "admin.docs.events.s1Text":
    "Wähle Veranstaltung erstellen und gib einen Titel mit bis zu 80 Zeichen sowie eine Beschreibung mit mindestens 100 Zeichen ein.",
  "admin.docs.events.s2Title": "Setze den Zeitplan.",
  "admin.docs.events.s2Text":
    "Wähle Datum, Start- und Endzeit, IANA-Zeitzone und Anmeldefrist. Start und Ende müssen am selben Tag liegen und die Endzeit muss nach der Startzeit kommen, damit eine Sitzung nie über Mitternacht läuft. Die Frist muss am oder vor dem Veranstaltungstag liegen; die Anmeldung schließt um 23:59 in der Zeitzone der Veranstaltung.",
  "admin.docs.events.s3Title": "Füge den Raum hinzu.",
  "admin.docs.events.s3Text":
    "Füge den Sitzungslink ein, setze die Teilnehmergrenze (1–500) und ergänze optional ein Veranstaltungsbild (JPG, PNG oder WebP, max. 5 MB) und Hinweise. Optionale Felder dürfen leer bleiben.",
  "admin.docs.events.s4Title": "Veröffentlichen und verwalten.",
  "admin.docs.events.s4Text":
    "Die Liste ist paginiert und nach Titel oder Beschreibung durchsuchbar; Status-Tabs zeigen die Server-Gesamtzahlen. Öffne Ansehen für Anmeldungen, Kommentarmoderation oder eine bestätigte Statusänderung.",
  "admin.docs.events.s5Title": "Aufnahme veröffentlichen.",
  "admin.docs.events.s5Text":
    "Beim Bearbeiten einer Veranstaltung wird eine neu hinzugefügte oder geänderte Aufzeichnungs-URL veröffentlicht und bestätigte Teilnehmende per E-Mail benachrichtigt. Änderungen an Zeitplan oder Link senden aktualisierte Details, eine Absage informiert per E-Mail. Erinnerungen gehen 24 Stunden und 1 Stunde vor Beginn raus.",
  "admin.docs.events.note":
    "Statusänderungen (absolvieren, absagen, archivieren, reaktivieren) fragen zuerst nach einer Bestätigung. Admins sehen unter Ansehen Anmeldungen, können einen Platz stornieren und CSV exportieren. Die Anmeldung stoppt bei 500 Teilnehmenden, auch bei älteren Veranstaltungen mit höherem gespeichertem Limit. Der Preis ist fest auf FREE — €0.00.",

  "admin.docs.disputes.title": "Streitfall lösen",
  "admin.docs.disputes.summary":
    "Ein Streitfall friert die Treuhand der Bestellung ein, bis du eine Entscheidung und ihren Grund festhältst.",
  "admin.docs.disputes.s1Title": "Lies die Forderung.",
  "admin.docs.disputes.s1Text": "Öffne Streitfälle und prüfe den Anspruch: übersetzter Grund, Beschreibung und Anhänge des Kunden, Antwort und Anhänge des Anbieters, vollständiger Fallverlauf, Bestellbetrag, Aufteilung Karte/Kontoguthaben, Stornohistorie des Anbieters und die Antwortfrist. Über Bestellung ansehen öffnest du die gefilterte Bestellliste.",
  "admin.docs.disputes.s2Title": "Markiere die Prüfung.",
  "admin.docs.disputes.s2Text":
    "Wähle In Prüfung markieren, sobald du startest, damit das Team sieht, dass der Fall bearbeitet wird.",
  "admin.docs.disputes.s3Title": "Wähle das Ergebnis.",
  "admin.docs.disputes.s3Text": "Kunde gewinnt erstattet den verbleibenden gezahlten Betrag (zuerst Karte, dann Kontoguthaben) und schließt die Bestellung, auch bei mit Guthaben bezahlten Bestellungen. Anbieter gewinnt gibt den Treuhandbetrag frei und erfordert eine Bestellung, die auf den Abschluss wartet. Teilweise Erstattung erstattet den eingegebenen Betrag und gibt den restlichen Treuhandbetrag als gekürzte Auszahlung frei. Abgebrochen weist den Streitfall ab und lässt die Bestellung unverändert, sodass eine auf den Abschluss wartende Bestellung nach ihrem Prüfungsfenster automatisch freigegeben werden kann.",
  "admin.docs.disputes.s4Title": "Halte den Grund fest.",
  "admin.docs.disputes.s4Text": "Füge eine interne Notiz hinzu und bestätige. Kunde gewinnt ist verfügbar, solange Geld erstattbar ist, auch bei Zahlungen mit Kontoguthaben; teilweise Erstattung erfordert eine auf den Abschluss wartende Bestellung und einen Betrag unter dem verbleibenden gezahlten Gesamtbetrag; Anbieter gewinnt erfordert eine auf den Abschluss wartende Bestellung. Schlägt die Treuhandfreigabe bei Anbieter gewinnt fehl, kehrt der Streitfall in die Prüfung zurück, ohne internen Fehlertext an eine Partei weiterzugeben.",
  "admin.docs.disputes.note": "Eine Erstattung oder Freigabe kann auf diesem Bildschirm nicht rückgängig gemacht werden; prüfe vor dem Bestätigen die Warnung und die Erklärung im Dialog. Erstattungen gehen, wenn möglich, auf die Karte zurück und nur dann auf Kontoguthaben, wenn die Kartenerstattung nicht abgeschlossen werden kann.",
  "admin.docs.withdrawals.title": "Dienstleister auszahlen",
  "admin.docs.withdrawals.summary":
    "Auszahlungsanfragen werden erst freigegeben und dann als bezahlt markiert, mit der Überweisungsreferenz.",
  "admin.docs.withdrawals.s1Title": "Filtere die Anfragen.",
  "admin.docs.withdrawals.s1Text":
    "Öffne Auszahlungen und filtere Angefordert, um zu sehen, was wartet.",
  "admin.docs.withdrawals.s2Title": "Gib zuerst frei.",
  "admin.docs.withdrawals.s2Text":
    "Wähle Freigeben und ergänze optional eine Notiz. Die Anfrage wechselt zu In Bearbeitung.",
  "admin.docs.withdrawals.s3Title": "Markiere als bezahlt.",
  "admin.docs.withdrawals.s3Text":
    "Wähle Als bezahlt markieren, trage die Stripe-Test-Referenz ein und bestätige.",
  "admin.docs.withdrawals.s4Title": "Lehne mit Grund ab.",
  "admin.docs.withdrawals.s4Text":
    "Wenn eine Anfrage nicht ausgezahlt werden kann, wähle Ablehnen und erkläre warum, damit der Dienstleister weiß, was zu ändern ist.",
  "admin.docs.withdrawals.note":
    "Freigeben bewegt kein Geld. Erst Als bezahlt markieren hält die Auszahlung fest.",

  "admin.docs.changelog.title": "Änderungsprotokoll lesen",
  "admin.docs.changelog.summary":
    "Die Seite Änderungsprotokoll hält jede Plattformversion in verständlicher Sprache fest, mit Links zu betroffenen Seiten, Rollen und Code.",
  "admin.docs.changelog.s1Title": "Öffne das Änderungsprotokoll.",
  "admin.docs.changelog.s1Text":
    "Wähle in der Seitenleiste Änderungsprotokoll. Versionen stehen neueste zuerst mit Datum, Typ, kurzer Zusammenfassung und den konkreten Änderungen. Mit den Typfiltern zeigst du Alle Änderungen, Neue Funktion, Fehlerbehebung, Verbesserung oder Wartung.",
  "admin.docs.changelog.s2Title": "Folge der Änderung zu ihren Seiten.",
  "admin.docs.changelog.s2Text":
    "Wo es zu finden ist verlinkt die betroffenen Dashboard- oder öffentlichen Seiten; Routenmuster mit Parametern öffnen sich aus einem bestimmten Datensatz. Wen es betrifft nennt die beteiligten Rollen, und der Abschluss verlinkt Autorinnen und Autoren, den GitHub-Commit und die Quelldateien.",
  "admin.docs.changelog.s3Title": "Prüfe die Live-Version.",
  "admin.docs.changelog.s3Text":
    "Die Karte oben zeigt Commit und Bereitstellungszeit der laufenden Version, sofern der Server sie liefert, mit Links zum passenden GitHub-Commit und Repository. Fehlen in der Umgebung Deployment-Daten, sagt die Karte das.",
  "admin.docs.changelog.note":
    "Die Seite ist nur für Admins und Super-Admins sichtbar. Jeder Push auf main muss vor dem Staging- oder Produktions-Deployment einen Eintrag im Änderungsprotokoll ergänzen; fehlt er, blockiert das CI-Gate die Bereitstellung.",

  "admin.changelog.eyebrow": "Änderungsprotokoll",
  "admin.changelog.title": "Jede Plattformänderung, verständlich erklärt",
  "admin.changelog.summary":
    "Was veröffentlicht wurde, wen es betrifft und wo du es findest. Jede Version, die main erreicht, wird vor dem Deployment hier eingetragen.",
  "admin.changelog.releaseCount": "{count} Veröffentlichungen",
  "admin.changelog.liveRelease": "Live-Version",
  "admin.changelog.deployedAt": "Bereitgestellt am {date}",
  "admin.changelog.deploymentUnknown":
    "In dieser Umgebung sind keine Deployment-Informationen verfügbar.",
  "admin.changelog.repoLink": "Repository öffnen",
  "admin.changelog.externalHint": "öffnet in einem neuen Tab",
  "admin.changelog.loading": "Plattformänderungen werden geladen…",
  "admin.changelog.errorTitle": "Änderungen konnten nicht geladen werden",
  "admin.changelog.errorBody":
    "Das Änderungsprotokoll ist gerade nicht verfügbar. Prüfe deine Verbindung und versuche es erneut.",
  "admin.changelog.emptyTitle": "Noch keine Änderungen erfasst",
  "admin.changelog.emptyBody":
    "Neue Plattformversionen erscheinen hier, sobald sie dokumentiert und bereitgestellt wurden.",
  "admin.changelog.emptyFilteredTitle": "Keine Änderungen für diesen Filter",
  "admin.changelog.emptyFilteredBody":
    "Wähle einen anderen Änderungstyp, um weitere Versionen zu sehen.",
  "admin.changelog.showAll": "Alle Versionen anzeigen",
  "admin.changelog.all": "Alle Änderungen",
  "admin.changelog.filterLabel": "Nach Änderungstyp filtern",
  "admin.changelog.resultCount": "{shown} von {total} Versionen angezeigt",
  "admin.changelog.highlights": "Was sich geändert hat",
  "admin.changelog.where": "Wo es zu finden ist",
  "admin.changelog.actors": "Wen es betrifft",
  "admin.changelog.shippedBy": "Veröffentlicht von",
  "admin.changelog.sources": "Code und Quellen",
  "admin.changelog.commit": "Commit {sha}",
  "admin.changelog.latest": "Neueste Version",
  "admin.changelog.type.feature": "Neue Funktion",
  "admin.changelog.type.fix": "Fehlerbehebung",
  "admin.changelog.type.improvement": "Verbesserung",
  "admin.changelog.type.maintenance": "Wartung",
  "admin.changelog.actor.admin": "Admins",
  "admin.changelog.actor.super_admin": "Super-Admins",
  "admin.changelog.actor.client": "Kunden",
  "admin.changelog.actor.service_provider": "Dienstleister",
  "admin.changelog.actor.service_provider_root": "Dienstleister-Inhaber",
  "admin.changelog.actor.service_provider_rep": "Dienstleister-Team",
  "admin.changelog.actor.guest": "Besucher",

  // Events unification and lifecycle
  "admin.events.validation.endTime": "Die Endzeit muss nach der Startzeit liegen und darf nicht über Mitternacht hinausgehen.",
  "admin.events.validation.datePast": "Wähle für eine neue Veranstaltung ein Datum ab heute.",
  "admin.events.statusConfirmTitle": "{action}?",
  "admin.events.statusConfirmAction": "Bestätigen",
  "admin.events.statusConfirmCancelBody": "„{title}“ absagen? Die Sitzung verschwindet aus öffentlichen Listen und bestätigte Teilnehmende werden per E-Mail benachrichtigt.",
  "admin.events.statusConfirmArchiveBody": "„{title}“ archivieren? Die Sitzung wird schreibgeschützt.",
  "admin.events.statusConfirmCompleteBody": "„{title}“ als abgeschlossen markieren? Die Anmeldung wird geschlossen und du kannst die Aufzeichnung anschließend veröffentlichen.",
  "admin.events.statusConfirmActivateBody": "„{title}“ reaktivieren? Die Sitzung wird aktiv und bei kommendem Termin öffentlich sichtbar.",
  "admin.events.stats.completedSessions": "Abgeschlossene Sitzungen",
  "admin.events.searchLabel": "Veranstaltungen suchen",
  "admin.events.searchPlaceholder": "Nach Titel oder Beschreibung suchen",
  "admin.events.recordingAvailableBadge": "Aufzeichnung verfügbar",
  "admin.events.recordingPendingBadge": "Aufzeichnung ausstehend",
  "admin.events.recordingMissing": "Für diese abgeschlossene Veranstaltung fehlt noch eine Aufzeichnungs-URL. Füge sie unter Bearbeiten hinzu.",
  "admin.events.openRecording": "Aufzeichnung öffnen",
  "admin.events.viewPublicPage": "Öffentliche Seite ansehen",
  "admin.events.fields.endTime": "Endzeit",
  "admin.events.registrations.title": "Anmeldungen",
  "admin.events.registrations.exportCsv": "CSV exportieren",
  "admin.events.registrations.searchLabel": "Anmeldungen suchen",
  "admin.events.registrations.searchPlaceholder": "Name, E-Mail oder Beruf suchen",
  "admin.events.registrations.statusAll": "Alle",
  "admin.events.registrations.statusConfirmed": "Bestätigt",
  "admin.events.registrations.statusCancelled": "Abgesagt",
  "admin.events.registrations.loading": "Anmeldungen werden geladen…",
  "admin.events.registrations.empty": "Noch keine Anmeldungen.",
  "admin.events.registrations.colName": "Name",
  "admin.events.registrations.colEmail": "E-Mail",
  "admin.events.registrations.colProfession": "Beruf",
  "admin.events.registrations.colRegistered": "Angemeldet",
  "admin.events.registrations.colStatus": "Status",
  "admin.events.registrations.colAction": "Aktion",
  "admin.events.registrations.cancelRegistration": "Anmeldung stornieren",
  "admin.events.registrations.confirmCancel": "Stornierung bestätigen",
  "admin.events.registrations.cancelling": "Wird storniert…",
  "admin.events.registrations.keep": "Behalten",
  "admin.events.registrations.cancelledNotice": "Anmeldung storniert und der Platz ist wieder frei.",
  "admin.events.registrations.exported": "Anmeldungen als CSV exportiert.",
  "admin.profile.title": "Profil",
  "admin.profile.description": "Deine Admin-Kontodaten und dein Profilbild.",
  "admin.profile.avatarAltNamed": "Profilbild von {name}",
  "admin.profile.photoHint": "JPEG, PNG oder WebP, bis zu 5 MB.",
  "admin.profile.roleLabel": "Rolle",
  "admin.profile.accountStatus": "Kontostatus",
  "admin.profile.identityVerifiedBadge": "Identität verifiziert",
  "admin.profile.memberSince": "Mitglied seit",
  "admin.profile.notProvided": "Nicht angegeben",
  "admin.profile.managedNote": "Name, E-Mail und Geburtsdatum werden in deinem Kontodatensatz verwaltet.",
  "admin.profile.loading": "Dein Profil wird geladen…",
  "admin.profile.loadErrorTitle": "Profil nicht verfügbar",
  "admin.profile.loadError": "Dein Profil konnte nicht geladen werden.",
  "admin.profile.noDataTitle": "Keine Profildaten",
  "admin.profile.noDataBody": "Wir konnten dein Admin-Profil nicht finden. Aktualisiere die Seite oder melde dich erneut an.",
  "admin.twoFactor.title": "Zwei-Faktor-Authentifizierung",
  "admin.twoFactor.description": "Schütze dein Admin-Konto mit einem Code aus einer Authenticator-App.",
  "admin.twoFactor.enabled": "An",
  "admin.twoFactor.disabled": "Aus",
  "admin.twoFactor.loading": "Zwei-Faktor-Status wird geprüft…",
  "admin.twoFactor.loadError": "Die Zwei-Faktor-Authentifizierung konnte nicht aktualisiert werden. Versuche es erneut.",
  "admin.twoFactor.intro": "Wenn die Zwei-Faktor-Authentifizierung aktiv ist, fragt die Anmeldung mit Passwort nach einem 6-stelligen Code aus deiner Authenticator-App.",
  "admin.twoFactor.setup": "Authenticator einrichten",
  "admin.twoFactor.setupTitle": "Füge dieses Konto zu deiner Authenticator-App hinzu",
  "admin.twoFactor.secretLabel": "Einrichtungsschlüssel",
  "admin.twoFactor.otpauthLabel": "Einrichtungslink",
  "admin.twoFactor.copy": "Kopieren",
  "admin.twoFactor.copied": "Kopiert",
  "admin.twoFactor.copyFailed": "Kopieren nicht möglich. Markiere den Wert und kopiere ihn manuell.",
  "admin.twoFactor.codeLabel": "6-stelliger Code",
  "admin.twoFactor.codeHintSetup": "Gib den Code aus deiner Authenticator-App ein, um die Einrichtung abzuschließen.",
  "admin.twoFactor.codeHintDisable": "Gib einen aktuellen 6-stelligen Code oder einen deiner Wiederherstellungscodes ein.",
  "admin.twoFactor.codeInvalid": "Gib den 6-stelligen Code aus deiner Authenticator-App ein.",
  "admin.twoFactor.recoveryCodeInvalid": "Gib den 6-stelligen Code oder einen Wiederherstellungscode wie ABCDE-12345 ein.",
  "admin.twoFactor.verifyEnable": "Prüfen und aktivieren",
  "admin.twoFactor.enabledNotice": "Die Zwei-Faktor-Authentifizierung ist aktiv.",
  "admin.twoFactor.recoveryTitle": "Wiederherstellungscodes speichern",
  "admin.twoFactor.recoveryHint": "Diese Codes werden nur einmal angezeigt. Bewahre sie sicher auf; jeder Code kann einmal genutzt werden, wenn du keinen Zugriff mehr auf deine Authenticator-App hast.",
  "admin.twoFactor.copyCodes": "Codes kopieren",
  "admin.twoFactor.codesSaved": "Ich habe die Codes gespeichert",
  "admin.twoFactor.disableOpen": "Zwei-Faktor-Authentifizierung deaktivieren",
  "admin.twoFactor.disableConfirm": "Zwei-Faktor-Authentifizierung deaktivieren",
  "admin.twoFactor.disabledNotice": "Die Zwei-Faktor-Authentifizierung ist aus.",
  "admin.twoFactor.enabledDetail": "Die Anmeldung fragt nach deinem Passwort nach einem Code. Deine Wiederherstellungscodes funktionieren jeweils einmal, wenn du deine Authenticator-App verlierst.",
  "admin.docs.profile.title": "Dein Admin-Profil prüfen",
  "admin.docs.profile.summary": "Dein Profil zeigt die Admin-Kontodaten, das Profilbild und die Sicherheitseinstellungen, die im gesamten Dashboard verwendet werden.",
  "admin.docs.profile.s1Title": "Profilbild ändern.",
  "admin.docs.profile.s1Text": "Öffne Profil und wähle Profilbild ändern. Wähle ein JPEG-, PNG- oder WebP-Bild bis 5 MB; das neue Bild erscheint sofort in der Kopfzeile des Dashboards.",
  "admin.docs.profile.s2Title": "Kontodaten prüfen.",
  "admin.docs.profile.s2Text": "Vorname, Nachname, E-Mail-Adresse, Geburtsdatum, Rolle und Beitrittsdatum werden schreibgeschützt angezeigt. Kontostatus und Identitätsprüfung erscheinen als Text-Badges, nie nur über Farbe.",
  "admin.docs.profile.s3Title": "Wissen, wo Kontodaten geändert werden.",
  "admin.docs.profile.s3Text": "Name, E-Mail und Geburtsdatum werden im Kontodatensatz verwaltet; diese Seite hat keinen Selbstbearbeitungs-Editor. Nutze Problem melden, wenn etwas nicht stimmt.",
  "admin.docs.profile.s4Title": "Zwei-Faktor-Authentifizierung aktivieren.",
  "admin.docs.profile.s4Text": "Wähle in der Karte Zwei-Faktor-Authentifizierung die Option Authenticator einrichten, füge den Einrichtungsschlüssel oder -link in deiner Authenticator-App hinzu und gib dann den 6-stelligen Code ein, um sie zu aktivieren. Speichere die einmal angezeigten Wiederherstellungscodes. Zum Deaktivieren gibst du einen aktuellen Code oder einen Wiederherstellungscode ein.",
  "admin.docs.profile.note": "Normale Admins und Super-Admins sehen dieselbe Profilseite. Foto-Upload und Zwei-Faktor-Einrichtung funktionieren für beide Rollen.",
  "admin.disputes.tab.cancelled": "Abgebrochen",
  "admin.disputes.reopenedBadge": "Wiedereröffnet",
  "admin.disputes.context.order": "Bestellung",
  "admin.disputes.context.openOrder": "Bestellung ansehen",
  "admin.disputes.context.service": "Leistung",
  "admin.disputes.context.orderAmount": "Bestellbetrag: {amount}",
  "admin.disputes.context.parties": "Beteiligte",
  "admin.disputes.context.providerLine": "Anbieter: {provider}",
  "admin.disputes.context.providerUnknown": "Anbieter",
  "admin.disputes.context.payment": "Zahlung & Erstattungen",
  "admin.disputes.context.paid": "Bezahlt: {amount}",
  "admin.disputes.context.cardPart": "Karte: {amount}",
  "admin.disputes.context.creditPart": "Guthaben: {amount}",
  "admin.disputes.context.remaining": "Noch erstattbar: {amount}",
  "admin.disputes.context.providerCancellations": "Anbieterstornierungen: {cancelled} von {total} Bestellungen",
  "admin.disputes.context.responseDeadline": "Frist für Anbieterantwort: {date}",
  "admin.disputes.partialAmountRequired": "Gib einen Erstattungsbetrag größer als null ein.",
  "admin.disputes.partialAmountRange": "Eine teilweise Erstattung muss kleiner als der verbleibende gezahlte Betrag sein ({amount}).",
  "admin.disputes.resolvedCreditFallback": "Streitfall entschieden, aber die Kartenerstattung konnte nicht abgeschlossen werden; der Kunde erhielt stattdessen Kontoguthaben.",
  "admin.disputes.partialRefund": "Teilweise Erstattung — Teil erstatten und Rest freigeben",
  "admin.disputes.partialAmountLabel": "Erstattungsbetrag (EUR)",
  "admin.disputes.partialAmountHint": "Muss kleiner als der verbleibende gezahlte Betrag sein ({amount}).",
  "admin.disputes.buyerWonHint": "Erstattet den verbleibenden gezahlten Betrag an den Kunden (zuerst Karte, dann Kontoguthaben) und schließt die Bestellung.",
  "admin.disputes.providerWonHint": "Gibt den Treuhandbetrag der Bestellung an den Anbieter frei und schließt die Bestellung ab.",
  "admin.disputes.partialRefundHint": "Erstattet den eingegebenen Betrag und gibt danach den verbleibenden Treuhandbetrag als gekürzte Auszahlung an den Anbieter frei und schließt die Bestellung ab.",
  "admin.disputes.cancelledHint": "Weist den Streitfall ab und lässt die Bestellung unverändert. Wartet die Bestellung auf den Abschluss, gelten weiterhin das bestehende Prüfungsfenster und die automatische Treuhandfreigabe.",
  "admin.disputes.autoReleaseNote": "Bei Abweisung endet das Prüfungsfenster dieser Bestellung weiterhin am {date}, und der Treuhandbetrag kann danach automatisch freigegeben werden.",
  "admin.disputes.refundedAmount": "Erstatteter Betrag: {amount}",
};

export default messages;
