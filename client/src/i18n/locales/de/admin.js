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
    "Veröffentliche Plattform-Sessions und behalte alle von Anbietern gehosteten Sessions im Überblick.",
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
    "Der Aufnahmelink muss eine gültige https://-URL sein.",
  "admin.events.updated": "Veranstaltung aktualisiert.",
  "admin.events.published": "Veranstaltung veröffentlicht.",
  "admin.events.markedCancelled": "Veranstaltung als storniert markiert.",
  "admin.events.markedArchived": "Veranstaltung als archiviert markiert.",
  "admin.events.markedCompleted":
    "Veranstaltung als abgeschlossen markiert.",
  "admin.events.markedActive": "Veranstaltung als aktiv markiert.",
  "admin.events.stats.active": "Aktive Veranstaltungen",
  "admin.events.stats.activeHint": "Anmeldung offen",
  "admin.events.stats.registrations": "Bestätigte Plätze",
  "admin.events.stats.registrationsHint":
    "Aktuelle Anmeldungen über alle Veranstaltungen",
  "admin.events.stats.needsAttention": "Handlungsbedarf",
  "admin.events.stats.needsAttentionHint":
    "Vergangene aktive oder fehlende Aufzeichnung",
  "admin.events.stats.stripUpcoming": "Bevorstehend: {count}",
  "admin.events.stats.stripRegistrations": "Anmeldungen: {count}",
  "admin.events.stats.stripFillRate": "Durchschnittliche Auslastung: {count}%",
  "admin.events.stats.stripRecordingsPending": "Aufzeichnungen ausstehend: {count}",
  "admin.events.count": "Veranstaltungen: {count}",
  "admin.events.cardSubtitle":
    "Plattform-Veranstaltungen werden von Admins veröffentlicht. Von Anbietern gehostete Veranstaltungen werden von ihrem Gastgeber verwaltet, solange du nicht eingreifst.",
  "admin.events.loading": "Veranstaltungen werden geladen…",
  "admin.events.emptyTitle": "Keine Veranstaltungen in dieser Ansicht",
  "admin.events.emptyText":
    "Veröffentliche eine kostenlose Session für Dienstleister und Kunden.",
  "admin.events.table.event": "Veranstaltung",
  "admin.events.table.host": "Gastgeber",
  "admin.events.table.caption": "Veranstaltungsliste",
  "admin.events.table.dateTime": "Datum & Uhrzeit",
  "admin.events.table.capacity": "Kapazität",
  "admin.events.table.actions": "Aktionen",
  "admin.events.filters.ariaLabel": "Veranstaltungsfilter",
  "admin.events.filters.hostLabel": "Gastgeber",
  "admin.events.filters.allHosts": "Alle Gastgeber",
  "admin.events.filters.platform": "Plattform",
  "admin.events.filters.providers": "Anbieter",
  "admin.events.filters.quickLabel": "Schnellfilter",
  "admin.events.filters.needsAttention": "Handlungsbedarf",
  "admin.events.filters.upcoming": "Kommend",
  "admin.events.filters.past": "Vergangen",
  "admin.events.statusFilterLabel": "Veranstaltungsstatus",
  "admin.events.listLabel": "Veranstaltungen",
  "admin.events.guideLink": "Veranstaltungsleitfaden",
  "admin.events.detail.tabsLabel": "Bereiche der Veranstaltung",
  "admin.events.detail.overview": "Übersicht",
  "admin.events.detail.comments": "Kommentare",
  "admin.events.ownership.platform": "Plattform",
  "admin.events.ownership.provider": "Anbieter",
  "admin.events.providerHostedNote": "Vom Anbieter gehostet · {host}",
  "admin.events.addRecording": "Aufzeichnung hinzufügen",
  "admin.events.exportAll": "Alle Anmeldungen exportieren",
  "admin.events.exportedAll": "Alle Anmeldungen als CSV exportiert.",
  "admin.events.lifecycle.liveSoon": "Live in Kürze",
  "admin.events.lifecycle.upcoming": "Kommend",
  "admin.events.lifecycle.registrationClosed": "Anmeldung geschlossen",
  "admin.events.lifecycle.endedNeedsCompletion": "Beendet — Abschluss nötig",
  "admin.events.editTitle": "Veranstaltung bearbeiten",
  "admin.events.publishHint":
    "Wird sofort für Dienstleister und Kunden veröffentlicht.",
  "admin.events.form.sectionBasics": "Grundlagen",
  "admin.events.form.sectionSchedule": "Zeitplan",
  "admin.events.form.sectionJoin": "Beitrittslink & Hinweise",
  "admin.events.form.sectionRecording": "Aufzeichnung",
  "admin.events.fields.title": "Titel",
  "admin.events.fields.titleHint": "{count}/80 Zeichen",
  "admin.events.fields.titlePlaceholder":
    "z. B. So beantragst du ein deutsches Studentenvisum",
  "admin.events.fields.description": "Beschreibung",
  "admin.events.fields.descriptionHint":
    "{count}/2000 · mindestens 100 Zeichen",
  "admin.events.fields.descriptionPlaceholder":
    "Agenda, Zielgruppe und Ergebnis",
  "admin.events.fields.date": "Veranstaltungsdatum",
  "admin.events.fields.startTime": "Startzeit",
  "admin.events.fields.timezone": "Zeitzone",
  "admin.events.fields.deadline": "Anmeldefrist",
  "admin.events.fields.capacity": "Kapazität",
  "admin.events.fields.link": "Teilnahmelink",
  "admin.events.fields.linkHint":
    "Zoom-, Teams- oder anderer Sitzungslink. Der Link wird nur an bestätigte Teilnehmende gesendet.",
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
  "admin.orders.viewOrder": "Bestellung ansehen",
  "admin.orders.subtitle":
    "Alle Bestellungen, Käufer, Anbieter und Streitfallstatus der Plattform.",
  "admin.orders.type": "Bestelltyp",
  "admin.orders.count": "{count} Bestellungen",
  "admin.orders.countOne": "1 Bestellung",
  "admin.orders.searchLabel": "Bestellungen suchen",
  "admin.orders.searchPlaceholder":
    "Bestellung, Leistung, Käufer oder Dienstleister suchen",
  "admin.orders.allStatuses": "Alle Status",
  "admin.orders.allTypes": "Alle Typen",
  "admin.orders.oneTime": "Einmalige Leistung",
  "admin.orders.timeline": "Laufender Plan",
  "admin.orders.disputesLabel": "Streitfälle",
  "admin.orders.disputeAll": "Alle Bestellungen",
  "admin.orders.disputeActive": "Aktive Streitfälle",
  "admin.orders.filteredOrder": "Bestellung {id} wird angezeigt",
  "admin.orders.clearFilters": "Filter zurücksetzen",
  "admin.orders.updating": "Bestellungen werden aktualisiert…",
  "admin.orders.refreshing": "Wird aktualisiert…",
  "admin.orders.loading": "Bestellungen werden geladen…",
  "admin.orders.tableLabel": "Bestelltabelle",
  "admin.orders.emptyTitle": "Keine Bestellungen für diese Ansicht",
  "admin.orders.emptyDescription":
    "Passe Status-, Typ- oder Streitfallfilter an, um mehr Bestellungen zu sehen.",
  "admin.orders.table.order": "Bestellung",
  "admin.orders.table.service": "Leistung",
  "admin.orders.table.parties": "Beteiligte",
  "admin.orders.table.amount": "Betrag",
  "admin.orders.table.dispute": "Streitfall",
  "admin.orders.untitled": "Unbenannte Leistung",
  "admin.orders.detailTitle": "Bestellung {id}",
  "admin.orders.detailSection.overview": "Übersicht",
  "admin.orders.detailSection.deadlines": "Fristen",
  "admin.orders.detailSection.payment": "Zahlung & Auszahlung",
  "admin.orders.detailSection.dispute": "Streitfall",
  "admin.orders.payoutStatus": "Auszahlungsstatus",
  "admin.orders.amountToProvider": "Betrag an Dienstleister",
  "admin.orders.cancellationRequested": "Stornierung angefragt",
  "admin.orders.declineReason": "Ablehnungsgrund",
  "admin.orders.openDisputes": "Streitfälle öffnen",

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
    "Die Glocke oben sammelt dieselben Freigabe-Links, du kannst also auch von einer Benachrichtigung aus starten. Die Schaltfläche Datenschutzeinstellungen im Seitenleisten-Footer öffnet die Auswahl zur Analyse-Einwilligung, in der du die Speicherung jederzeit akzeptieren, ablehnen oder widerrufen kannst.",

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
    "Suche, filtere und öffne einen schreibgeschützten Datensatz für jede Bestellung der Plattform.",
  "admin.docs.orders.s1Title": "Finde die Bestellung.",
  "admin.docs.orders.s1Text":
    "Suche nach Bestellnummer, Leistung, Käufer oder Dienstleister. Nutze das Status-Auswahlfeld für die sechs Bestellstatus, das Auswahlfeld Bestelltyp für einmalige Leistungen und laufende Pläne und das Auswahlfeld Streitfälle für aktive Streitfälle oder einen bestimmten Streitfallstatus. Filter, Seite und eine Bestellungsansicht bleiben in der Seitenadresse, sodass Neuladen, Zurück/Vor und geteilte Links sie behalten.",
  "admin.docs.orders.s2Title": "Lies die Liste.",
  "admin.docs.orders.s2Text":
    "Bestellungen werden neueste zuerst aufgeführt. Jede Zeile auf dem Desktop bzw. jede Karte auf Mobil zeigt Bestellnummer und Datum, Leistung und Typ, die Beteiligten (Name und E-Mail des Käufers sowie den Link zum Dienstleister, falls vorhanden), den Betrag, den Status, die Frist mit Überfällig oder Bald fällig, wenn sie zutrifft, und den Streitfallstatus.",
  "admin.docs.orders.s3Title": "Öffne den Bestelldatensatz.",
  "admin.docs.orders.s3Text":
    "Wähle die Bestellnummer oder Bestellung ansehen, um einen schreibgeschützten Bestelldatensatz zu öffnen. Er zeigt eine Übersicht mit Links zu Leistung, zum Zeitplan bei Zeitplan-Bestellungen und zum Dienstleister sowie Fristen, Zahlungs- und Auszahlungsübersicht und einen etwaigen Streitfall mit einem Link zu Streitfälle öffnen. Der Datensatz enthält keine Erstattungs- oder Bearbeitungsaktionen.",
  "admin.docs.orders.s4Title": "Bearbeite Geld und Streitfälle woanders.",
  "admin.docs.orders.s4Text":
    "Rückerstattungen und Zahlungsfreigaben entscheidest du unter Streitfälle; Auszahlungen an Dienstleister laufen über Auszahlungen. Über Bestellung ansehen auf einer Streitfall-Karte öffnet sich Bestellungen nur mit dieser Bestellung, gekennzeichnet mit Bestellung {id}; setze den Filter zurück, um wieder die vollständige Liste zu sehen.",
  "admin.docs.events.title":
    "Plattform-Events veröffentlichen und alle Events betreuen",
  "admin.docs.events.summary":
    "Events sind kostenlose, aufgezeichnete Sessions von Germany Assist und verifizierten Anbietern. Admins veröffentlichen Plattform-Sessions und betreuen jede vom Anbieter gehostete Session in einer Liste.",
  "admin.docs.events.s1Title": "Finde jede Veranstaltung.",
  "admin.docs.events.s1Text":
    "Status-Tabs zeigen die Server-Gesamtzahlen für Alle, Aktiv, Abgeschlossen, Abgesagt und Archiviert. Die Suche prüft Titel, Beschreibung und Gastgeber-Anbieter; der Gastgeber-Filter grenzt auf Alle Gastgeber, Plattform oder Anbieter ein. Die Spalte Gastgeber nennt Germany Assist oder den Anbieter mit einem Plattform- oder Anbieter-Badge. Schnellfilter wechseln zwischen Handlungsbedarf, Kommend und Vergangen; wähle den aktiven Filter erneut, um ihn aufzuheben. Unter Tablet-Breite wird die Tabelle zu gestapelten Karten mit Aktionen Ansehen und Bearbeiten.",
  "admin.docs.events.s2Title": "Lies die Kacheln richtig.",
  "admin.docs.events.s2Text":
    "Aktive Veranstaltungen zeigt, wie viele Veranstaltungen gerade offen für Anmeldungen sind, nicht jede Veranstaltung mit aktivem Status. Bestätigte Plätze summiert die aktuellen Anmeldungen über alle Veranstaltungen. Handlungsbedarf zählt aktive Veranstaltungen mit vergangenem Datum oder vergangener Frist sowie abgeschlossene Veranstaltungen ohne Aufzeichnungs-URL; ein Klick auf die Kachel wendet denselben Filter an. Kommende Listen sind nach dem nächsten Termin sortiert, vergangene oder archivierte Listen nach dem neuesten zuerst.",
  "admin.docs.events.s3Title": "Lege die Session an.",
  "admin.docs.events.s3Text":
    "Wähle Veranstaltung erstellen. Vor dem Absenden prüft das Formular den Titel (3–80 Zeichen), die Beschreibung (100–2000 Zeichen), ein Datum ab heute, Start- und Endzeit am selben Tag mit Endzeit nach Startzeit, eine Anmeldefrist am oder vor dem Veranstaltungstag, eine Teilnehmerzahl von 1 bis 500, einen gültigen http://- oder https://-Veranstaltungslink sowie ein optionales Bild. Alle Veranstaltungen sind kostenlos und es gibt keine Preisgestaltung. Das Feld Aufnahme-URL erscheint nur beim Bearbeiten, weil eine Aufzeichnung erst nach der Session ergänzt wird; die Aufnahme-URL muss eine gültige https://-URL sein.",
  "admin.docs.events.s4Title": "Arbeite mit dem Detailbereich.",
  "admin.docs.events.s4Text":
    "Öffne Ansehen für die Tabs Übersicht, Anmeldungen und Kommentare. Die Badges im Kopf folgen dem Lebenszyklus (Kommend, Live in Kürze, Beendet — Abschluss nötig, Aufzeichnung verfügbar, Aufzeichnung ausstehend, Abgesagt oder Archiviert), der Zugehörigkeit Plattform oder Anbieter und dem Aufzeichnungsstatus. Die Übersicht zeigt Gastgeber, Frist, Platzfüllung, Beitrittslink und Hinweise. Bearbeite eine vom Anbieter gehostete Veranstaltung nur, wenn du eingreifen musst; der Bearbeiten-Dialog nennt sie Vom Anbieter gehostet · {host}. Abgesagte und archivierte Veranstaltungen haben keine Aktion Bearbeiten. Die Übersicht zeigt außerdem einen Füllbalken mit Prozentangabe.",
  "admin.docs.events.s5Title": "Verwalte Anmeldungen und Aufzeichnungen.",
  "admin.docs.events.s5Text":
    "Der Tab Anmeldungen durchsucht Name, E-Mail und Beruf, filtert nach Status, zeigt an, ob die Bestätigungs-E-Mail versendet wurde, und exportiert CSV für die aktuellen Filter. Storniere einen Platz oder stelle eine stornierte Anmeldung mit Inline-Bestätigung wieder her; Wiederherstellen fehlt, wenn die Veranstaltung selbst abgesagt oder archiviert ist, und bei einer vollen Veranstaltung meldet die App, dass kein Platz wiederhergestellt werden kann. Eine abgeschlossene Veranstaltung ohne Aufzeichnung zeigt eine Warnung mit der Aktion Aufzeichnung hinzufügen; das Eintragen der Aufnahme-URL unter Bearbeiten veröffentlicht sie und benachrichtigt bestätigte Teilnehmende per E-Mail. Der Tab Kommentare erscheint nur bei aktiven Veranstaltungen oder abgeschlossenen Veranstaltungen mit Aufzeichnung; Admins können dort Kommentare moderieren.",
  "admin.docs.events.s6Title": "Ändere den Status und halte die Liste aktuell.",
  "admin.docs.events.s6Text":
    "Als abgeschlossen markieren schließt die Anmeldung auf einer aktiven Veranstaltung, damit du die Aufzeichnung danach veröffentlichen kannst. Veranstaltung absagen verlangt zuerst eine rote Bestätigung, entfernt die Session aus öffentlichen Listen und benachrichtigt bestätigte Teilnehmende per E-Mail. Archivieren macht die Veranstaltung schreibgeschützt; Reaktivieren setzt eine abgesagte oder archivierte Veranstaltung zurück auf Aktiv. Erinnerungen gehen 24 Stunden und 1 Stunde vor Beginn aktiver Veranstaltungen raus, und die Anmeldung stoppt bei 500 Teilnehmenden, auch bei älteren Veranstaltungen mit höherem gespeichertem Limit.",
  "admin.docs.events.s7Title": "Übersichtleiste, Auslastung und Sammelexport.",
  "admin.docs.events.s7Text":
    "Eine Übersichtleiste über der Liste zeigt bevorstehende Veranstaltungen, aktuelle Anmeldungen, die durchschnittliche Auslastung und ausstehende Aufzeichnungen — alles aus vorhandenen Daten abgeleitet. Kapazitätszellen enthalten einen Auslastungsbalken. Zeilen mit Handlungsbedarf bieten direkt Als abgeschlossen markieren für beendete aktive Sitzungen und Aufzeichnung hinzufügen für abgeschlossene Sitzungen ohne Aufzeichnung. Alle Anmeldungen exportieren in der Kopfzeile lädt jede Anmeldung über alle Veranstaltungen als eine CSV-Datei mit Veranstaltungs-Spalte herunter.",
  "admin.docs.events.s8Title": "Fehlende Aufzeichnungen nachverfolgen.",
  "admin.docs.events.s8Text":
    "Ausstehende Aufzeichnungen in der Übersichtleiste ist eine Schaltfläche: Sie wendet das Schnellauswahl-Segment Ausstehende Aufzeichnungen an, das abgeschlossene Veranstaltungen ohne Aufzeichnungs-URL auflistet. Fehlt eine Aufzeichnung, sendet die Plattform dem Ersteller 24 Stunden nach Eventende eine Erinnerungs-E-Mail und nach 72 Stunden eine letzte Erinnerung; ist sie nach 7 Tagen immer noch fehlend, erhalten alle Admins eine Eskalations-E-Mail und eine In-App-Benachrichtigung, alle 14 Tage wiederholt, bis das Problem gelöst ist. Die Events-Zeile in der Seitenleiste zeigt ein Zähler-Badge, solange Aufzeichnungen auf die Eskalation warten. Bei einem abgeschlossenen Event ohne Aufzeichnung sendet Erinnerung senden dem Ersteller sofort eine E-Mail, unabhängig vom automatischen Zeitplan; der gespeicherte Erinnerungszähler bleibt auf zwei begrenzt, sodass die automatische Eskalationsfrist unverändert bleibt.",
  "admin.docs.events.note":
    "Vom Anbieter gehostete Veranstaltungen werden von ihrem Gastgeber verwaltet, solange kein Admin eingreift. Vergangene Veranstaltungen bleiben aktiv, bis jemand sie als abgeschlossen markiert, und erscheinen deshalb unter Handlungsbedarf als Beendet — Abschluss nötig. Der Link Veranstaltungsleitfaden im Kopf der Veranstaltungsseite öffnet dieses Handbuch. Änderungen an Zeitplan oder Beitrittslink senden Teilnehmenden die aktualisierten Details per E-Mail; eine Absage informiert sie, dass die Session abgesagt wurde. Alle Veranstaltungen sind kostenlos.",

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

  "admin.docs.affiliates.title": "Das Partnerprogramm verwalten",
  "admin.docs.affiliates.summary":
    "Partner sind Empfehlungspartner nur auf Einladung. Super-Admins erstellen Einladungslinks; Admins prüfen Partner und genehmigen die monatlichen Auszahlungschargen.",
  "admin.docs.affiliates.s1Title": "Partner einladen (Super-Admin).",
  "admin.docs.affiliates.s1Text":
    "Öffne Partner → Einladungslinks und erstelle einen Anmeldelink, optional an eine E-Mail gebunden und mit eigenem Provisionssatz. Das Programm wird nicht öffentlich beworben.",
  "admin.docs.affiliates.s2Title": "Partner und Empfehlungen prüfen.",
  "admin.docs.affiliates.s2Text":
    "Der Tab Partner listet jeden Partner mit Empfehlungszahl, auszahlbarem Guthaben und Gesamtprovisionen. Öffne eine Zeile für geworbene Kunden, Provisionsverlauf und Auszahlungschargen. Admins sehen hier Kunden-PII; Partner niemals.",
  "admin.docs.affiliates.s3Title": "Monatliche Auszahlungscharge genehmigen.",
  "admin.docs.affiliates.s3Text":
    "Chargen werden automatisch am 1. jedes Monats für Guthaben ab 50 € erstellt. Markiere eine Charge in Auszahlungschargen nach dem Geldversand mit der Überweisungsreferenz als bezahlt.",
  "admin.docs.affiliates.s4Title": "Fehlschläge und Statusänderungen behandeln.",
  "admin.docs.affiliates.s4Text":
    "Markiere eine Charge mit Notiz als fehlgeschlagen und ihre Provisionen rollen in den nächsten Monat. Super-Admins können Partner in der Detailansicht pausieren, reaktivieren oder beenden; pausierte Partner verdienen keine neuen Provisionen.",
  "admin.docs.affiliates.note":
    "Partnerprovisionen betragen 1 % des Bestellwerts und werden aus der Plattformgebühr gezahlt — der 80-%-Anteil des Anbieters wird nie reduziert. Unter 50 € wird das Guthaben automatisch übertragen.",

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
  "admin.events.searchLabel": "Veranstaltungen suchen",
  "admin.events.searchPlaceholder":
    "Nach Titel, Beschreibung oder Gastgeber suchen",
  "admin.events.recordingAvailableBadge": "Aufzeichnung verfügbar",
  "admin.events.recordingPendingBadge": "Aufzeichnung ausstehend",
  "admin.events.recordingMissing":
    "Für diese abgeschlossene Veranstaltung fehlt noch eine Aufzeichnungs-URL.",
  "admin.events.openRecording": "Aufzeichnung öffnen",
  "admin.events.filters.recordingsPending": "Aufzeichnungen ausstehend",
  "admin.events.sendRecordingReminder": "Erinnerung senden",
  "admin.events.recordingReminderSent": "Erinnerung an den Event-Ersteller gesendet.",
  "admin.events.recordingProviderDetected": "Erkannt: {provider}",
  "admin.events.copyRecordingLink": "Aufzeichnungslink kopieren",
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
  "admin.events.registrations.restoreRegistration": "Anmeldung wiederherstellen",
  "admin.events.registrations.confirmRestore": "Wiederherstellung bestätigen",
  "admin.events.registrations.restoring": "Wird wiederhergestellt…",
  "admin.events.registrations.restoreConfirm": "Platz von {name} wiederherstellen? Der Platz wird erneut reserviert und die Kapazität aktualisiert.",
  "admin.events.registrations.restoredNotice": "Anmeldung wiederhergestellt und der Platz ist erneut reserviert.",
  "admin.events.registrations.confirmationSent": "Bestätigung gesendet {date}",
  "admin.events.registrations.reminder24Sent": "Erinnerung 24h gesendet {date}",
  "admin.events.registrations.reminder1Sent": "Erinnerung 1h gesendet {date}",
  "admin.events.registrations.confirmationPending": "Bestätigung ausstehend",
  "admin.events.registrations.tableCaption": "Anmeldungen zur Veranstaltung",
  "admin.events.registrations.statusFilterLabel":
    "Anmeldungen nach Status filtern",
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
  "admin.notifications.subtitle":
    "Gemeinsamer Betriebs-Posteingang für Leistungsgenehmigungen und Streitfälle. Wenn du einen Eintrag als gelesen markierst, ändert sich das für alle Admins.",
  "admin.notifications.superAdminSubtitle":
    "Gemeinsamer Betriebs-Posteingang für Leistungsgenehmigungen, Streitfälle und Analysehinweise. Wenn du einen Eintrag als gelesen markierst, ändert sich das für alle Admins.",
  "admin.notifications.sharedNote":
    "Der Lesestatus wird mit allen Admins und Super-Admins geteilt.",
  "admin.notifications.emptyTitle": "Keine Admin-Benachrichtigungen",
  "admin.notifications.emptyBody":
    "Leistungsgenehmigungen, Streitfälle und Plattform-Updates erscheinen in diesem gemeinsamen Posteingang.",
  "admin.docs.notifications.title": "Benachrichtigungen",
  "admin.docs.notifications.summary":
    "Verfolge Leistungsgenehmigungen, Streitfälle und Plattform-Updates in einem gemeinsamen Admin-Posteingang.",
  "admin.docs.notifications.s1Title": "Den gemeinsamen Posteingang öffnen.",
  "admin.docs.notifications.s1Text":
    "Die Seite Benachrichtigungen öffnet beim Tab Ungelesen. Nutze die Tabs Ungelesen, Alle und Gelesen sowie Filter für Kategorie, Zeitraum und Dringend; die ausgewählten Filter bleiben in der Seiten-URL.",
  "admin.docs.notifications.s2Title": "Die zugehörige Seite öffnen.",
  "admin.docs.notifications.s2Text":
    "Wähle den Titel oder eine Aktion einer Benachrichtigung, um sie als gelesen zu markieren und die zugehörige Bestellliste, den Leistungseintrag, die Streitfallseite oder die Verifizierungswarteschlange zu öffnen. Klappe Details auf, wenn weitere Felder enthalten sind.",
  "admin.docs.notifications.s3Title": "Lesestatus steuern.",
  "admin.docs.notifications.s3Text":
    "Nutze den Lesestatus-Schalter auf einer Karte, um eine Benachrichtigung zwischen gelesen und ungelesen umzuschalten, oder Alle als gelesen markieren, um alle ungelesenen Hinweise zu erledigen. Rückgängig stellt jede Benachrichtigung wieder her, die Alle als gelesen markieren geändert hat.",
  "admin.docs.notifications.s4Title": "Wissen, was geteilt wird.",
  "admin.docs.notifications.s4Text":
    "Alle Admins und Super-Admins teilen diesen Posteingang; das Markieren eines Eintrags als gelesen ändert ihn für das gesamte Team. Analysehinweise werden nur Super-Admins angezeigt.",
  "admin.docs.notifications.note":
    "Der Tab Benachrichtigungen in der Seitenleiste und die Glocke in der Kopfzeile zeigen die Anzahl ungelesener Hinweise. Das Öffnen einer Benachrichtigung markiert sie für alle Admins als gelesen.",

  "admin.docs.support.title": "Supportberichte",
  "admin.docs.support.summary":
    "Lies Berichte aus allen Dashboards, halte den Fortschritt fest und markiere sie als gelöst.",
  "admin.docs.support.s1Title": "Supportberichte öffnen.",
  "admin.docs.support.s1Text":
    "Öffne Supportberichte in der Dashboard-Seitenleiste. Filtere nach Status oder Thema und durchsuche Betreff und Nachrichten, um einen Bericht zu finden.",
  "admin.docs.support.s2Title": "Einen Bericht prüfen.",
  "admin.docs.support.s2Text":
    "Öffne einen Bericht, um Nachricht, meldende Person, Konto-E-Mail, Rolle sowie angehängten Seiten-, Bestell- oder Leistungskontext zu lesen. Per E-Mail antworten öffnet dein Mailprogramm mit der Adresse der meldenden Person.",
  "admin.docs.support.s3Title": "Verfolgen und erledigen.",
  "admin.docs.support.s3Text":
    "Verschiebe einen Bericht in In Prüfung, während du daran arbeitest, und in Gelöst, wenn er erledigt ist. Interne Notizen sehen nur Admins.",
  "admin.docs.support.note":
    "Berichte werden in der Plattformdatenbank gespeichert und können auf dieser Seite nicht gelöscht werden. Füge niemals Passwörter, Kartennummern oder Geheimnisse in interne Notizen ein.",
  "admin.docs.safety.title": "Trust & Safety",
  "admin.docs.safety.summary":
    "Prüfe erkannte Signale für verdächtige Aktivitäten, beobachte das Risiko von Anbietern und Nutzern und passe die Erkennungsschwellen an.",
  "admin.docs.safety.s1Title": "Trust & Safety öffnen.",
  "admin.docs.safety.s1Text":
    "Öffne Trust & Safety in der Dashboard-Seitenleiste. Der Signal-Feed listet jedes erkannte Signal — geteilte Kontaktdaten, Zahlungs-Steuerung, Stornierungen nach Chat, Bewertungsschübe, Geschwindigkeitsanomalien, Mehrfachkonten und Chargebacks — filterbar nach Typ, Schweregrad und Status.",
  "admin.docs.safety.s2Title": "Ein Signal prüfen.",
  "admin.docs.safety.s2Text":
    "Markiere ein Signal während der Prüfung als In Prüfung und danach als Bestätigt, Eskaliert oder Abgewiesen. Signale speichern nur Verweise und berechnete Metadaten, niemals Nachrichteninhalte. Die Erkennung sperrt oder warnt niemanden automatisch.",
  "admin.docs.safety.s3Title": "Risiko beobachten.",
  "admin.docs.safety.s3Text":
    "Das Risiko-Dashboard fasst aktive Signale zu Risiko-Werten für Anbieter und Nutzer zusammen, alle 6 Stunden neu berechnet. Öffne ein Anbieter-Risikoprofil für Stornierungsrate im Plattformvergleich, Bewertungsgeschwindigkeit, Chat-Stornierungs-Korrelation und verknüpfte Konten.",
  "admin.docs.safety.s4Title": "Alarmregeln anpassen.",
  "admin.docs.safety.s4Text":
    "Alarmregeln legen die Schwellenwerte der Erkennung fest — Stornierungsrate, Chat-Fenster, Bewertungsschub, Anmelde-Geschwindigkeit und Chargebacks. Änderungen gelten für den nächsten geplanten Lauf; Signale mit hoher oder kritischer Schwere können Admins auch per E-Mail benachrichtigen, wenn die Regel den E-Mail-Kanal enthält.",
  "admin.docs.safety.note":
    "Rohsignale werden nach 90 Tagen gelöscht; bestätigte und eskalierte Fälle bleiben als Maßnahmen-Nachweis erhalten. Maßnahmen bleiben in der Anbieter-Verwaltung.",

  "admin.supportReports.title": "Supportberichte",
  "admin.supportReports.subtitle":
    "Berichte aus allen Dashboards. Öffne einen Bericht, um die Nachricht zu lesen, per E-Mail zu antworten und seinen Status zu aktualisieren.",
  "admin.supportReports.tab.all": "Alle",
  "admin.supportReports.tab.received": "Eingegangen",
  "admin.supportReports.tab.inReview": "In Prüfung",
  "admin.supportReports.tab.resolved": "Gelöst",
  "admin.supportReports.status.received": "Eingegangen",
  "admin.supportReports.status.in_review": "In Prüfung",
  "admin.supportReports.status.resolved": "Gelöst",
  "admin.supportReports.searchLabel": "Berichte durchsuchen",
  "admin.supportReports.searchPlaceholder": "Betreff und Nachrichten durchsuchen",
  "admin.supportReports.searchSubmit": "Suchen",
  "admin.supportReports.categoryLabel": "Thema",
  "admin.supportReports.category.all": "Alle Themen",
  "admin.supportReports.category.account": "Konto oder Anmeldung",
  "admin.supportReports.category.payment": "Zahlung oder Auszahlung",
  "admin.supportReports.category.order": "Bestellung oder Leistung",
  "admin.supportReports.category.technical": "Technisches Problem",
  "admin.supportReports.category.abuse": "Missbrauch oder Sicherheit",
  "admin.supportReports.category.other": "Etwas anderes",
  "admin.supportReports.table.caption": "Supportberichte",
  "admin.supportReports.column.reference": "Referenz",
  "admin.supportReports.column.subject": "Betreff",
  "admin.supportReports.column.category": "Thema",
  "admin.supportReports.column.reporter": "Meldende Person",
  "admin.supportReports.column.provider": "Anbieter",
  "admin.supportReports.column.created": "Eingereicht",
  "admin.supportReports.column.status": "Status",
  "admin.supportReports.openReport": "Bericht {reference} öffnen",
  "admin.supportReports.loading": "Supportberichte werden geladen…",
  "admin.supportReports.loadError":
    "Supportberichte konnten nicht geladen werden. Bitte versuche es erneut.",
  "admin.supportReports.emptyTitle": "Keine Supportberichte",
  "admin.supportReports.emptyBody":
    "Berichte aus jedem Dashboard erscheinen hier.",
  "admin.supportReports.emptyFilteredTitle":
    "Keine Berichte passen zu diesen Filtern",
  "admin.supportReports.emptyFilteredBody":
    "Versuche einen anderen Status, ein anderes Thema oder einen anderen Suchbegriff.",
  "admin.supportReports.clearFilters": "Filter zurücksetzen",
  "admin.supportReports.reporterFallback": "Unbekannte Person",
  "admin.supportReports.providerFallback": "—",
  "admin.supportReports.detail.heading": "Supportbericht",
  "admin.supportReports.detail.loading": "Bericht wird geladen…",
  "admin.supportReports.detail.loadError":
    "Dieser Bericht konnte nicht geladen werden. Bitte versuche es erneut.",
  "admin.supportReports.detail.back": "Zurück zu den Supportberichten",
  "admin.supportReports.detail.reference": "Referenz",
  "admin.supportReports.detail.category": "Thema",
  "admin.supportReports.detail.submitted": "Eingereicht",
  "admin.supportReports.detail.updated": "Zuletzt aktualisiert",
  "admin.supportReports.detail.resolvedAt": "Gelöst",
  "admin.supportReports.detail.message": "Nachricht",
  "admin.supportReports.detail.reporter": "Meldende Person",
  "admin.supportReports.detail.reporterName": "Name",
  "admin.supportReports.detail.reporterEmail": "Konto-E-Mail",
  "admin.supportReports.detail.reporterRole": "Rolle",
  "admin.supportReports.detail.provider": "Anbieter",
  "admin.supportReports.detail.context": "Angehängter Kontext",
  "admin.supportReports.detail.contextEmpty":
    "Diesem Bericht wurde kein Kontext angehängt.",
  "admin.supportReports.detail.sourcePath": "Seite",
  "admin.supportReports.detail.order": "Bestellung",
  "admin.supportReports.detail.service": "Leistung",
  "admin.supportReports.detail.locale": "Sprache",
  "admin.supportReports.detail.theme": "Design",
  "admin.supportReports.detail.build": "App-Version",
  "admin.supportReports.detail.notificationFailed":
    "E-Mail-Benachrichtigung für diesen Bericht fehlgeschlagen.",
  "admin.supportReports.detail.internalNote": "Interne Notiz",
  "admin.supportReports.detail.internalNoteHint":
    "Nur Admins sehen diese Notiz. Füge niemals Passwörter, Kartennummern oder Geheimnisse ein.",
  "admin.supportReports.detail.saveNote": "Notiz speichern",
  "admin.supportReports.detail.savingNote": "Wird gespeichert…",
  "admin.supportReports.detail.noteSaved": "Interne Notiz gespeichert.",
  "admin.supportReports.detail.noteError":
    "Die Notiz konnte nicht gespeichert werden. Bitte versuche es erneut.",
  "admin.supportReports.detail.actions": "Statusaktionen",
  "admin.supportReports.detail.startReview": "Prüfung starten",
  "admin.supportReports.detail.markResolved": "Als gelöst markieren",
  "admin.supportReports.detail.reopen": "Wieder in Prüfung öffnen",
  "admin.supportReports.detail.updating": "Wird aktualisiert…",
  "admin.supportReports.detail.statusUpdated":
    "Status auf {status} aktualisiert.",
  "admin.supportReports.detail.statusError":
    "Der Berichtsstatus konnte nicht aktualisiert werden. Bitte versuche es erneut.",
  "admin.supportReports.detail.replyByEmail": "Per E-Mail antworten",

  "route.account-deletions": "Kontolöschungen",

  "admin.accountDeletions.title": "Kontolöschungen",
  "admin.accountDeletions.subtitle":
    "Prüfe Anträge auf Kontolöschung während der 14-tägigen Wartezeit. Öffne einen Antrag, um Blockaden, Verlauf und interne Notizen zu sehen.",
  "admin.accountDeletions.tabsLabel": "Status der Kontolöschungsanträge",
  "admin.accountDeletions.tab.scheduled": "Geplant",
  "admin.accountDeletions.tab.blocked": "Blockiert",
  "admin.accountDeletions.tab.completed": "Abgeschlossen",
  "admin.accountDeletions.tab.cancelled": "Storniert",
  "admin.accountDeletions.status.scheduled": "Geplant",
  "admin.accountDeletions.status.blocked": "Blockiert",
  "admin.accountDeletions.status.completed": "Abgeschlossen",
  "admin.accountDeletions.status.cancelled": "Storniert",
  "admin.accountDeletions.reason.noLongerNeeded": "Nicht mehr benötigt",
  "admin.accountDeletions.reason.privacyConcern": "Datenschutzbedenken",
  "admin.accountDeletions.reason.tooExpensive": "Zu teuer",
  "admin.accountDeletions.reason.switchedService": "Dienst gewechselt",
  "admin.accountDeletions.reason.other": "Sonstiges",
  "admin.accountDeletions.actor.admin": "Admin",
  "admin.accountDeletions.actor.superAdmin": "Super-Admin",
  "admin.accountDeletions.actor.user": "Nutzer:in",
  "admin.accountDeletions.actor.provider": "Dienstleister:in",
  "admin.accountDeletions.actor.system": "System",
  "admin.accountDeletions.withdrawalStatus.requested": "Angefordert",
  "admin.accountDeletions.withdrawalStatus.processing": "In Bearbeitung",
  "admin.accountDeletions.withdrawalStatus.paid": "Ausgezahlt",
  "admin.accountDeletions.withdrawalStatus.failed": "Fehlgeschlagen",
  "admin.accountDeletions.withdrawalStatus.cancelled": "Storniert",
  "admin.accountDeletions.withdrawalStatus.pending": "Ausstehend",
  "admin.accountDeletions.searchLabel": "Anträge durchsuchen",
  "admin.accountDeletions.searchPlaceholder": "Nach Name oder E-Mail suchen",
  "admin.accountDeletions.searchSubmit": "Suchen",
  "admin.accountDeletions.table.caption": "Kontolöschungsanträge",
  "admin.accountDeletions.column.account": "Konto",
  "admin.accountDeletions.column.requested": "Angefordert",
  "admin.accountDeletions.column.scheduledFor": "Geplant für",
  "admin.accountDeletions.column.timeRemaining": "Verbleibende Zeit",
  "admin.accountDeletions.column.reason": "Grund",
  "admin.accountDeletions.column.blockers": "Blockaden",
  "admin.accountDeletions.column.status": "Status",
  "admin.accountDeletions.openRequest":
    "Kontolöschungsantrag für {name} öffnen",
  "admin.accountDeletions.openRequestAction": "Antrag öffnen",
  "admin.accountDeletions.loading":
    "Kontolöschungsanträge werden geladen…",
  "admin.accountDeletions.loadError":
    "Kontolöschungsanträge konnten nicht geladen werden. Bitte versuche es erneut.",
  "admin.accountDeletions.emptyTitle": "Keine Kontolöschungsanträge",
  "admin.accountDeletions.emptyBody":
    "Neue Anträge erscheinen hier, sobald eine Person den Löschvorgang startet.",
  "admin.accountDeletions.emptyFilteredTitle":
    "Keine Anträge passen zu diesen Filtern",
  "admin.accountDeletions.emptyFilteredBody":
    "Versuche einen anderen Status oder Suchbegriff.",
  "admin.accountDeletions.clearFilters": "Filter zurücksetzen",
  "admin.accountDeletions.userFallback": "Unbekannte Person",
  "admin.accountDeletions.time.dueNow": "Jetzt fällig",
  "admin.accountDeletions.duration.daysHours":
    "{days} T {hours} Std.",
  "admin.accountDeletions.duration.hoursMinutes":
    "{hours} Std. {minutes} Min.",
  "admin.accountDeletions.duration.minutes": "{minutes} Min.",
  "admin.accountDeletions.duration.underMinute": "<1 Min.",

  "admin.accountDeletions.detail.heading": "Kontolöschungsantrag",
  "admin.accountDeletions.detail.loading": "Löschantrag wird geladen…",
  "admin.accountDeletions.detail.loadError":
    "Dieser Löschantrag konnte nicht geladen werden. Bitte versuche es erneut.",
  "admin.accountDeletions.detail.back": "Zurück zu Kontolöschungen",
  "admin.accountDeletions.detail.requestSummary": "Antragsübersicht",
  "admin.accountDeletions.detail.requestId": "Antrags-ID",
  "admin.accountDeletions.detail.timeRemaining": "Verbleibende Zeit",
  "admin.accountDeletions.detail.reasonCategory": "Grundkategorie",
  "admin.accountDeletions.detail.reasonText": "Grund der Person",
  "admin.accountDeletions.detail.reasonEmpty":
    "Es wurde kein Freitext-Grund angegeben.",
  "admin.accountDeletions.detail.blockedReason": "Blockadegrund",
  "admin.accountDeletions.detail.cancelledBy": "Storniert von",
  "admin.accountDeletions.detail.cancelledByUser": "Nutzer:in",
  "admin.accountDeletions.detail.cancelledByAdmin": "Admin (ID {id})",
  "admin.accountDeletions.detail.cancelledByAdminNoId": "Admin",
  "admin.accountDeletions.detail.cancelledBySystem": "System",
  "admin.accountDeletions.detail.blockers": "Blockaden",
  "admin.accountDeletions.detail.blockersEmpty":
    "Keine aktiven Blockaden erfasst.",
  "admin.accountDeletions.detail.blockerAmount": "Betrag",
  "admin.accountDeletions.detail.blockerCount": "Anzahl",
  "admin.accountDeletions.detail.blockerDetails": "Details",
  "admin.accountDeletions.detail.blockerFinanceLinkLabel": "Finanzseite",
  "admin.accountDeletions.detail.blockerFinanceLink":
    "Finanzseite öffnen",
  "admin.accountDeletions.detail.actions.heading": "Admin-Aktionen",
  "admin.accountDeletions.detail.actions.policy":
    "Admins können eine Löschung nicht genehmigen, ausführen, die 14-tägige Frist verkürzen oder eine abgeschlossene Löschung rückgängig machen. Ein ausstehender Antrag kann nur mit einer Notiz storniert werden.",
  "admin.accountDeletions.detail.actions.cancel": "Antrag stornieren",
  "admin.accountDeletions.detail.actions.cancelUnavailable":
    "Dieser Antrag kann nicht storniert werden, da er bereits den Status {status} hat.",
  "admin.accountDeletions.detail.actions.cancelDialogTitle":
    "Kontolöschungsantrag stornieren",
  "admin.accountDeletions.detail.actions.cancelDialogBody":
    "Durch das Stornieren wird das Konto wiederhergestellt und die Person per E-Mail informiert. Die 14-tägige Frist kann nicht verkürzt werden; die Person kann später einen neuen Antrag starten. Die Notiz ist erforderlich und wird im Audit-Protokoll gespeichert.",
  "admin.accountDeletions.detail.actions.cancelNoteLabel": "Storno-Notiz",
  "admin.accountDeletions.detail.actions.cancelNoteHint":
    "Erforderlich. Erkläre, warum der Antrag storniert wird; dies wird im Audit-Protokoll gespeichert.",
  "admin.accountDeletions.detail.actions.cancelNotePlaceholder":
    "Warum wird dieser Löschantrag storniert?",
  "admin.accountDeletions.detail.actions.cancelNoteRequired":
    "Gib eine Notiz ein, bevor du den Antrag stornierst.",
  "admin.accountDeletions.detail.actions.cancelConfirm": "Antrag stornieren",
  "admin.accountDeletions.detail.actions.cancelConfirming":
    "Wird storniert…",
  "admin.accountDeletions.detail.actions.cancelClose": "Antrag behalten",
  "admin.accountDeletions.detail.actions.cancelSuccess":
    "Löschantrag storniert. Die Person wurde per E-Mail informiert.",
  "admin.accountDeletions.detail.actions.cancelError":
    "Dieser Löschantrag konnte nicht storniert werden. Bitte versuche es erneut.",
  "admin.accountDeletions.detail.actions.cancelConflict":
    "Dieser Antrag kann nicht mehr storniert werden.",
  "admin.accountDeletions.detail.note.heading": "Interne Notizen",
  "admin.accountDeletions.detail.note.description":
    "Nur Admins sehen interne Notizen. Jede Notiz wird mit deiner Admin-ID und einem Zeitstempel gespeichert.",
  "admin.accountDeletions.detail.note.label": "Interne Notiz hinzufügen",
  "admin.accountDeletions.detail.note.hint":
    "Erforderlich. Füge niemals Passwörter, Kartennummern oder Geheimnisse ein.",
  "admin.accountDeletions.detail.note.placeholder":
    "Kontext für das Admin-Team hinzufügen",
  "admin.accountDeletions.detail.note.required":
    "Gib eine Notiz ein, bevor du speicherst.",
  "admin.accountDeletions.detail.note.save": "Notiz speichern",
  "admin.accountDeletions.detail.note.saving": "Wird gespeichert…",
  "admin.accountDeletions.detail.note.saved": "Interne Notiz gespeichert.",
  "admin.accountDeletions.detail.note.error":
    "Die Notiz konnte nicht gespeichert werden. Bitte versuche es erneut.",
  "admin.accountDeletions.detail.note.historyHeading":
    "Gespeicherte Notizen",
  "admin.accountDeletions.detail.note.empty":
    "Noch keine internen Notizen.",
  "admin.accountDeletions.detail.note.undated": "Datum nicht erfasst",
  "admin.accountDeletions.detail.note.adminId": "Admin-ID {id}",
  "admin.accountDeletions.detail.dates.heading": "Wichtige Daten",
  "admin.accountDeletions.detail.dates.requestedAt": "Angefordert",
  "admin.accountDeletions.detail.dates.scheduledFor": "Geplant für",
  "admin.accountDeletions.detail.dates.blockedAt": "Blockiert",
  "admin.accountDeletions.detail.dates.cancelledAt": "Storniert",
  "admin.accountDeletions.detail.dates.completedAt": "Abgeschlossen",
  "admin.accountDeletions.detail.dates.reminderSentAt":
    "Erinnerung gesendet",
  "admin.accountDeletions.detail.timeline.heading": "Antragsverlauf",
  "admin.accountDeletions.detail.timeline.empty":
    "Noch keine Ereignisse erfasst.",
  "admin.accountDeletions.detail.timeline.requested":
    "Löschung angefordert",
  "admin.accountDeletions.detail.timeline.scheduledFor":
    "Geplantes Löschdatum",
  "admin.accountDeletions.detail.timeline.reminderSent":
    "48-Stunden-Erinnerung gesendet",
  "admin.accountDeletions.detail.timeline.blocked": "Antrag blockiert",
  "admin.accountDeletions.detail.timeline.cancelled": "Antrag storniert",
  "admin.accountDeletions.detail.timeline.completed":
    "Konto anonymisiert und Löschung abgeschlossen",
  "admin.accountDeletions.detail.notifications.heading":
    "Benachrichtigungsverlauf",
  "admin.accountDeletions.detail.notifications.empty":
    "Für diese Anfrage wurden keine Admin-Benachrichtigungen gespeichert.",
  "admin.accountDeletions.detail.notifications.untitled":
    "Kontolöschungs-Benachrichtigung",
  "admin.accountDeletions.detail.audit.heading": "Audit-Verlauf",
  "admin.accountDeletions.detail.audit.empty":
    "Keine Audit-Einträge erfasst.",
  "admin.accountDeletions.detail.audit.entryLabel": "Audit: {action}",
  "admin.accountDeletions.detail.audit.actor": "Akteur",
  "admin.accountDeletions.detail.audit.reason": "Grund",
  "admin.accountDeletions.detail.audit.oldValue": "Vorher",
  "admin.accountDeletions.detail.audit.newValue": "Nachher",
  "admin.accountDeletions.detail.related.user": "Nutzerkonto",
  "admin.accountDeletions.detail.related.openUsers":
    "Nutzerkonten öffnen",
  "admin.accountDeletions.detail.related.name": "Name",
  "admin.accountDeletions.detail.related.email": "E-Mail",
  "admin.accountDeletions.detail.related.role": "Rolle",
  "admin.accountDeletions.detail.related.id": "Nutzer-ID",
  "admin.accountDeletions.detail.related.withdrawals": "Auszahlungen",
  "admin.accountDeletions.detail.related.openWithdrawals":
    "Auszahlungen öffnen",
  "admin.accountDeletions.detail.related.noWithdrawals":
    "Für dieses Konto wurden keine Auszahlungen gefunden.",
  "admin.accountDeletions.detail.related.finalBalance": "Restguthaben",
  "admin.accountDeletions.detail.related.orders": "Bestellungen",
  "admin.accountDeletions.detail.related.openOrders":
    "Bestellungen öffnen",
  "admin.accountDeletions.detail.related.noOrders":
    "Für dieses Konto wurden keine Bestellungen gefunden.",
  "admin.accountDeletions.detail.related.orderLink":
    "Bestellung {id} öffnen",

  "admin.docs.accountDeletions.title": "Kontolöschungsanträge prüfen",
  "admin.docs.accountDeletions.summary":
    "Sieh dir Löschanträge während der festen 14-tägigen Wartezeit an, prüfe Blockaden und storniere einen ausstehenden Antrag mit einer Notiz.",
  "admin.docs.accountDeletions.s1Title": "Kontolöschungen öffnen.",
  "admin.docs.accountDeletions.s1Text":
    "Öffne Kontolöschungen in der Dashboard-Seitenleiste; die Seite ist für Admins und Super-Admins verfügbar. Nutze die Tabs Geplant, Blockiert, Abgeschlossen und Storniert und suche nach Name oder E-Mail. Geplant ist der Standard-Tab.",
  "admin.docs.accountDeletions.s2Title": "Antrag lesen.",
  "admin.docs.accountDeletions.s2Text":
    "Öffne einen Antrag, um Grundkategorie und -text, wichtige Daten, Blockaden mit Beträgen und Finanzlinks, den Antragsverlauf, das Audit-Protokoll, interne Notizen und einen Bereich mit Verknüpfungen zu Nutzerkonten, Auszahlungen und Bestellungen zu sehen; jede Bestellung führt zur jeweiligen Bestellansicht.",
  "admin.docs.accountDeletions.s3Title": "Blockaden vor einer Löschung kennen.",
  "admin.docs.accountDeletions.s3Text":
    "Die Löschung ist blockiert, solange eines davon zutrifft: verfügbares Anbieterguthaben, eine angeforderte oder in Bearbeitung befindliche Auszahlung, noch nicht ausgezahlte ausstehende Einnahmen, offene Bestellungen oder Streitfälle, eine Anbieter-Organisation mit verbleibenden Teammitgliedern, aktiven freigegebenen Leistungen oder aktiven Veranstaltungen, ein weiterer ausstehender Antrag oder eine Passwort- oder Zwei-Faktor-Änderung in den letzten 24 Stunden. Auszahlungen müssen als bezahlt markiert werden, bevor die Löschung ausgeführt werden kann. Anbieterguthaben unter 50 € können über eine Restguthaben-Auszahlung aus dem Löschablauf beglichen werden. Der stündliche Worker prüft die Blockaden zum geplanten Zeitpunkt erneut und blockiert statt zu anonymisieren, wenn noch welche bestehen – es wird also nichts gelöscht, solange Geld geschuldet wird; Admins können eine Löschung weder genehmigen noch ausführen.",
  "admin.docs.accountDeletions.s4Title":
    "Nur bei Bedarf stornieren und interne Notizen hinzufügen.",
  "admin.docs.accountDeletions.s4Text":
    "Antrag stornieren ist nur für geplante und blockierte Anträge verfügbar und erfordert eine Notiz (bis 1000 Zeichen); das Stornieren stellt das Konto wieder her, hebt durch den Antrag pausierte Leistungen auf, informiert die Person per E-Mail und wird im Audit-Protokoll erfasst. Interne Notiz hinzufügen speichert eine mit Zeitstempel und Admin-ID versehene Notiz, die nur Admins sehen.",
  "admin.docs.accountDeletions.note":
    "Admins können eine Löschung nicht genehmigen, ausführen oder verkürzen und einen abgeschlossenen Antrag nicht rückgängig machen. Die 14-tägige Frist ist fest; der stündliche Worker anonymisiert Konten nach Ablauf der Frist, während Finanz- und Auditdaten mit der internen Nutzer-ID verknüpft bleiben; stornierte, blockierte und abgeschlossene Anträge bleiben dokumentiert. Ein blockierter Antrag behält seine ursprünglichen Daten, und die Person muss die Blockaden klären und neu beantragen, damit eine neue 14-tägige Frist beginnt. Füge niemals Passwörter, Kartennummern oder Geheimnisse in Notizen ein.",

  // Provider type change requests review queue
  "admin.typeRequests.title": "Anfragen zur Kontotyp-Änderung",
  "admin.typeRequests.subtitle":
    "Prüfe Anfragen von Freiberuflern, die ein Firmen- oder Schulkonto werden möchten. Durch das Genehmigen ändern sich der Kontotyp des Dienstleisters und seine geprüften rechtlichen Angaben.",
  "admin.typeRequests.statusFilter": "Nach Status filtern",
  "admin.typeRequests.all": "Alle",
  "admin.typeRequests.typeCompany": "Firma",
  "admin.typeRequests.typeSchool": "Schule",
  "admin.typeRequests.table.provider": "Dienstleister",
  "admin.typeRequests.table.requestedType": "Angefragter Typ",
  "admin.typeRequests.table.legalDetails": "Rechtliche Angaben",
  "admin.typeRequests.table.documents": "Dokumente",
  "admin.typeRequests.requestTitle": "Anfrage #{id}",
  "admin.typeRequests.submittedOn": "Eingereicht am {date}",
  "admin.typeRequests.viewProfile": "Profil ansehen",
  "admin.typeRequests.currentType": "Aktueller Typ: {type}",
  "admin.typeRequests.legalName": "Rechtlicher Name",
  "admin.typeRequests.registrationNumber": "Registernummer",
  "admin.typeRequests.vatId": "USt-IdNr.",
  "admin.typeRequests.legalAddress": "Adresse",
  "admin.typeRequests.notes": "Notizen",
  "admin.typeRequests.rejectionReason": "Ablehnungsgrund",
  "admin.typeRequests.noDocuments": "Keine Dokumente angehängt",
  "admin.typeRequests.downloadDocument": "Dokument herunterladen",
  "admin.typeRequests.confirmRejection": "Anfrage ablehnen",
  "admin.typeRequests.rejectPrompt":
    "Optional eine Begründung hinzufügen, die der Dienstleister im Profil-Editor lesen kann.",
  "admin.typeRequests.rejectionPlaceholder": "Begründung (optional)",
  "admin.typeRequests.approveSuccess":
    "Anfrage genehmigt. {name} hat jetzt den angefragten Kontotyp und die geprüften rechtlichen Angaben.",
  "admin.typeRequests.rejectSuccess":
    "Anfrage abgelehnt. Der Dienstleister kann eine neue Anfrage senden.",
  "admin.typeRequests.empty": "Keine Kontotyp-Anfragen in dieser Ansicht.",

  // Admin guide: type change requests section
  "admin.docs.typeRequests.title": "Anfragen zur Kontotyp-Änderung",
  "admin.docs.typeRequests.summary":
    "Prüfe Anfragen von Freiberuflern, die ein Firmen- oder Schulkonto werden möchten.",
  "admin.docs.typeRequests.s1Title": "Warteschlange öffnen",
  "admin.docs.typeRequests.s1Text":
    "Du findest Kontotyp-Anfragen unter Dienstleister in der Seitenleiste. Offene Anfragen erscheinen mit Dienstleister, angefragtem Typ und Eingangsdatum.",
  "admin.docs.typeRequests.s2Title": "Angaben prüfen",
  "admin.docs.typeRequests.s2Text":
    "Vergleiche rechtlichen Namen, Registernummer, USt-IdNr. und Adresse mit den angehängten Dokumenten. Lade jedes Dokument herunter, um es mit den Angaben abzugleichen.",
  "admin.docs.typeRequests.s3Title": "Genehmigen oder ablehnen",
  "admin.docs.typeRequests.s3Text":
    "Durch das Genehmigen ändert sich der Kontotyp des Dienstleisters sofort und die geprüften rechtlichen Angaben werden im Profil gespeichert. Beim Ablehnen wird optional eine Begründung gespeichert, die der Dienstleister lesen kann; er kann dann eine neue Anfrage senden.",
  "admin.docs.typeRequests.note":
    "Ein Dienstleister kann nur eine offene Anfrage haben. Hat sich der Kontotyp nach dem Einreichen geändert, schlägt das Genehmigen fehl und die Anfrage muss abgelehnt werden. Freiberufliche Konten können den Typ nicht im Profil-Editor ändern – der Server lehnt direkte Änderungen ab.",
  "admin.employerInvites.title": "Arbeitgeber-Einladungen",
  "admin.employerInvites.subtitle": "Arbeitgeberkonten sind nur auf Einladung zugänglich. Erstellen Sie einen Anmeldelink und senden Sie ihn dem Arbeitgeber.",
  "admin.employerInvites.createTitle": "Arbeitgeber einladen",
  "admin.employerInvites.createHint": "Der Arbeitgeber erhält eine E-Mail mit einem sicheren Link zur Kontoerstellung.",
  "admin.employerInvites.email": "E-Mail-Adresse",
  "admin.employerInvites.companyName": "Unternehmensname",
  "admin.employerInvites.create": "Einladungslink erstellen",
  "admin.employerInvites.creating": "Wird erstellt…",
  "admin.employerInvites.inviteCreated": "Einladung erstellt",
  "admin.employerInvites.inviteRevoked": "Einladung widerrufen",
  "admin.employerInvites.inviteResent": "Einladung erneut gesendet",
  "admin.employerInvites.signupLink": "Anmeldelink",
  "admin.employerInvites.copyLink": "Link kopieren",
  "admin.employerInvites.copied": "Kopiert",
  "admin.employerInvites.listTitle": "Einladungen",
  "admin.employerInvites.emptyTitle": "Noch keine Einladungen",
  "admin.employerInvites.emptyBody": "Erstellen Sie einen Einladungslink, um den ersten Arbeitgeber aufzunehmen.",
  "admin.employerInvites.status": "Status",
  "admin.employerInvites.created": "Erstellt",
  "admin.employerInvites.resend": "Erneut senden",
  "admin.employerInvites.revoke": "Widerrufen",
  "admin.employerInvites.status.pending": "Ausstehend",
  "admin.employerInvites.status.accepted": "Angenommen",
  "admin.employerInvites.status.revoked": "Widerrufen",
  "admin.employerInvites.status.expired": "Abgelaufen",
  "admin.docs.employers.title": "Arbeitgeber einladen",
  "admin.docs.employers.summary": "Arbeitgeberkonten sind nur auf Einladung zugänglich. Sie erstellen den Anmeldelink; der Arbeitgeber registriert sich nie über die öffentliche Seite.",
  "admin.docs.employers.s1Title": "Arbeitgeber-Einladungen öffnen",
  "admin.docs.employers.s1Text": "Finden Sie Arbeitgeber-Einladungen in der Seitenleiste. Dort sind alle Einladungen mit E-Mail, Unternehmen und Status aufgelistet.",
  "admin.docs.employers.s2Title": "Link erstellen",
  "admin.docs.employers.s2Text": "Geben Sie E-Mail und Unternehmensname ein und erstellen Sie die Einladung. Der rohe Anmeldelink wird einmal angezeigt — kopieren Sie ihn und senden Sie ihn dem Arbeitgeber. Eine E-Mail mit dem Link wird ebenfalls automatisch versendet.",
  "admin.docs.employers.s3Title": "Widerrufen oder erneut senden",
  "admin.docs.employers.s3Text": "Ausstehende Einladungen können widerrufen (der Link funktioniert nicht mehr) oder erneut gesendet werden (ein neuer Link wird erstellt und per E-Mail versendet). Angenommene, widerrufene und abgelaufene Einladungen können nicht geändert werden.",
  "admin.docs.employers.note": "Nur Admins und Super-Admins können Arbeitgeber-Einladungen verwalten. Arbeitgeber erreichen das Portal unter /dashboard, nachdem sie die Einladung angenommen und ihre E-Mail bestätigt haben. Kandidatenprofile sind nur für Arbeitgeber sichtbar, wenn der Kunde seinen Offener-für-Angebote-Status aktiviert hat.",

  // Admin hiring marketplace oversight (ADR 0017)
  "admin.docs.hiring.title": "Hiring-Marktplatz-Übersicht",
  "admin.docs.hiring.summary":
    "Alle Stellenanzeigen, Kandidatenkontakte und Vermittlungen auf der Plattform einsehen, Stellenanzeigen moderieren und Einstellungen kommentieren.",
  "admin.docs.hiring.s1Title": "Trichter beobachten",
  "admin.docs.hiring.s1Text":
    "Die Hiring-Übersicht unter /dashboard/hiring/overview zeigt Arbeitgeber-, Stellenanzeigen- und Kandidatenzahlen, den Kontakt-Trichter mit Konversionsraten und letzte Aktivitäten. Nutze sie als Datengrundlage für künftige Preisgespräche — es wird keine Zahlung eingezogen.",
  "admin.docs.hiring.s2Title": "Stellenanzeigen moderieren",
  "admin.docs.hiring.s2Text":
    "Unter /dashboard/hiring/job-posts sind alle Stellenanzeigen aller Arbeitgeber aufgeführt. Öffne eine Anzeige, um sie zu pausieren oder zu schließen oder um sie mit einer nur intern sichtbaren Notiz zur Prüfung zu markieren. Anzeigen werden über diese Fläche nie gelöscht, und Arbeitgeber werden in dieser Phase nicht über Markierungen benachrichtigt. Der Wertbericht zeigt, was der Arbeitgeber von seiner Präsenz hat.",
  "admin.docs.hiring.s3Title": "Kandidaten prüfen (protokolliert)",
  "admin.docs.hiring.s3Text":
    "Unter /dashboard/hiring/candidates durchsuchst du denselben Pool interessierter Kandidaten wie die Arbeitgeber und öffnest eine 360°-Ansicht mit dem gesamten Kontaktverlauf. Jede Suche und jedes Profil wird im Audit-Log aufgezeichnet. E-Mail und Telefon werden hier nie angezeigt — sie bleiben im Benutzerverzeichnis.",
  "admin.docs.hiring.s4Title": "Kontakte und Einstellungen klären",
  "admin.docs.hiring.s4Text":
    "Unter /dashboard/hiring/introductions sind alle Kontakte über alle Arbeitgeber mit ihrem Status aufgeführt. Öffne einen Kontakt für den vollständigen Datensatz und den Nachrichtenkontext zur Streitklärung. Super-Admins können eine Admin-Notiz zu einer Einstellung hinzufügen, z. B. telefonisch mit dem Arbeitgeber bestätigt. Die privaten Notizen des Arbeitgebers werden nie angezeigt.",
  "admin.docs.hiring.note":
    "Nur Admins und Super-Admins haben Zugriff auf die Hiring-Flächen; Einstellungsnotizen sind nur für Super-Admins. Die Kandidatensichtbarkeit erfordert weiterhin das Opt-in des Kunden (Offener-für-Angebote-Status), genau wie bei Arbeitgebern. Stellenanzeigen werden weiterhin nur von Arbeitgebern erstellt — Admins moderieren nur.",

  "admin.hiring.common.allStatuses": "Alle Status",
  "admin.hiring.common.actions": "Aktionen",

  "admin.hiring.overview.title": "Hiring-Marktplatz",
  "admin.hiring.overview.subtitle":
    "Alle Stellenanzeigen, Einladungen, Kandidatenkontakte und Vermittlungen auf der Plattform — und wie sich der Marktplatz entwickelt.",
  "admin.hiring.overview.statActiveEmployers": "Arbeitgeber",
  "admin.hiring.overview.statVerifiedHint": "{count} verifiziert",
  "admin.hiring.overview.statActiveJobPosts": "Aktive Stellenanzeigen",
  "admin.hiring.overview.statTotalHint": "{count} gesamt",
  "admin.hiring.overview.statOptedInCandidates": "Interessierte Kandidaten",
  "admin.hiring.overview.statIntroductions30d": "Kontakte (30 Tage)",
  "admin.hiring.overview.statHires30d": "Einstellungen (30 Tage)",
  "admin.hiring.overview.funnelTitle": "Kontakt-Trichter",
  "admin.hiring.overview.funnelHint":
    "Alle Kontakte auf der Plattform nach aktuellem Status. Die Konversionsraten sind die Datengrundlage für künftige Preisentscheidungen — es wird keine Zahlung eingezogen.",
  "admin.hiring.overview.funnelAcceptRate": "{value} % bis zur Annahme",
  "admin.hiring.overview.funnelConversationRate": "{value} % bis zum Gespräch",
  "admin.hiring.overview.funnelHireRate": "{value} % eingestellt",
  "admin.hiring.overview.funnelTotal": "{count} Kontakte gesamt",
  "admin.hiring.overview.activityTitle": "Letzte Aktivitäten",
  "admin.hiring.overview.colActivity": "Aktivität",
  "admin.hiring.overview.colDetail": "Details",
  "admin.hiring.overview.colDate": "Datum",
  "admin.hiring.overview.activity.invite_accepted": "Einladung angenommen",
  "admin.hiring.overview.activity.job_post_created": "Stellenanzeige erstellt",
  "admin.hiring.overview.activity.introduction": "Kontaktaufnahme",
  "admin.hiring.overview.activity.hired": "Einstellung",
  "admin.hiring.overview.emptyTitle": "Noch keine Hiring-Aktivitäten",
  "admin.hiring.overview.emptyBody":
    "Laden Sie einen Arbeitgeber ein, um den Marktplatz zu starten — Stellenanzeigen, Kandidaten und Kontakte erscheinen dann hier.",
  "admin.hiring.overview.emptyCta": "Einladungszentrale öffnen",

  "admin.hiring.jobPosts.title": "Stellenanzeigen-Übersicht",
  "admin.hiring.jobPosts.subtitle":
    "Alle Stellenanzeigen aller Arbeitgeber. Moderation nur über den Status — Anzeigen werden nie gelöscht.",
  "admin.hiring.jobPosts.searchLabel": "Suche",
  "admin.hiring.jobPosts.searchPlaceholder": "Titel oder Beschreibung suchen…",
  "admin.hiring.jobPosts.filterStatus": "Status",
  "admin.hiring.jobPosts.listTitle": "Alle Stellenanzeigen",
  "admin.hiring.jobPosts.listHint": "{count} Stellenanzeigen",
  "admin.hiring.jobPosts.emptyTitle": "Keine Stellenanzeigen gefunden",
  "admin.hiring.jobPosts.emptyBody":
    "Keine Stellenanzeigen entsprechen diesen Filtern. Arbeitgeber erstellen Anzeigen in ihrem eigenen Portal.",
  "admin.hiring.jobPosts.colEmployer": "Arbeitgeber",
  "admin.hiring.jobPosts.colModeration": "Moderation",
  "admin.hiring.jobPosts.flagged": "Zur Prüfung markiert",
  "admin.hiring.jobPosts.valueReport": "Wertbericht",
  "admin.hiring.jobPosts.detailTitle": "Stellenanzeige",
  "admin.hiring.jobPosts.employmentType.full_time": "Vollzeit",
  "admin.hiring.jobPosts.employmentType.part_time": "Teilzeit",
  "admin.hiring.jobPosts.employmentType.contract": "Vertrag",
  "admin.hiring.jobPosts.employmentType.internship": "Praktikum",
  "admin.hiring.jobPosts.employmentType.ausbildung": "Ausbildung",
  "admin.hiring.jobPosts.location": "Ort",
  "admin.hiring.jobPosts.category": "Kategorie",
  "admin.hiring.jobPosts.languageRequirements": "Sprachanforderungen",
  "admin.hiring.jobPosts.german": "Deutsch",
  "admin.hiring.jobPosts.english": "Englisch",
  "admin.hiring.jobPosts.created": "Erstellt",
  "admin.hiring.jobPosts.moderationNote": "Admin-Notiz",
  "admin.hiring.jobPosts.introductionsTitle": "Kontakte zu dieser Anzeige",
  "admin.hiring.jobPosts.noIntroductions": "Noch keine Kontakte beziehen sich auf diese Anzeige.",
  "admin.hiring.jobPosts.moderationTitle": "Moderation",
  "admin.hiring.jobPosts.pause": "Pausieren",
  "admin.hiring.jobPosts.close": "Schließen",
  "admin.hiring.jobPosts.flag": "Zur Prüfung markieren",
  "admin.hiring.jobPosts.unflag": "Markierung entfernen",
  "admin.hiring.jobPosts.flagNoteLabel": "Notiz zur Markierung (optional)",
  "admin.hiring.jobPosts.flagNoteHint":
    "Nur für Admins sichtbar. Der Arbeitgeber wird in dieser Phase nicht benachrichtigt.",
  "admin.hiring.jobPosts.flagNotePlaceholder": "z. B. Gehaltsrahmen wirkt unrealistisch",
  "admin.hiring.jobPosts.moderationHint":
    "Moderation ändert den Status der Anzeige oder setzt eine nur intern sichtbare Markierung. Anzeigen werden über diese Fläche nie gelöscht.",
  "admin.hiring.jobPosts.moderated.pause": "Stellenanzeige pausiert",
  "admin.hiring.jobPosts.moderated.close": "Stellenanzeige geschlossen",
  "admin.hiring.jobPosts.moderated.flag": "Stellenanzeige zur Prüfung markiert",
  "admin.hiring.jobPosts.moderated.unflag": "Markierung entfernt",

  "admin.hiring.valueReport.title": "Arbeitgeber-Wertbericht",
  "admin.hiring.valueReport.memberSince": "Mitglied seit",
  "admin.hiring.valueReport.metric.activeJobPosts": "Aktive Stellenanzeigen",
  "admin.hiring.valueReport.metric.candidatesReached": "Erreichte Kandidaten",
  "admin.hiring.valueReport.metric.totalIntroductions": "Kontakte",
  "admin.hiring.valueReport.metric.responseRate": "Antwortrate",
  "admin.hiring.valueReport.metric.conversationsOpened": "Eröffnete Gespräche",
  "admin.hiring.valueReport.metric.hires": "Einstellungen",
  "admin.hiring.valueReport.noIntroductionsYet":
    "Noch keine Kontakte — der erste Kontakt startet die Uhr.",
  "admin.hiring.valueReport.timeToFirst":
    "Der erste Kontakt kam {days} Tage nach der Registrierung.",
  "admin.hiring.valueReport.hint":
    "Aus der eigenen Aktivität des Arbeitgebers berechnet. Für Verlängerungsgespräche nutzbar — es wird keine Gebühr eingezogen.",

  "admin.hiring.candidates.title": "Kandidaten-Übersicht",
  "admin.hiring.candidates.subtitle":
    "Durchsuchen Sie denselben Pool interessierter Kandidaten wie die Arbeitgeber. Kontaktdaten werden hier nie angezeigt.",
  "admin.hiring.candidates.searchLabel": "Suche",
  "admin.hiring.candidates.minIntroductions": "Von Arbeitgebern kontaktiert",
  "admin.hiring.candidates.minIntroductionsOption": "Mindestens {count}",
  "admin.hiring.candidates.germanShort": "DE",
  "admin.hiring.candidates.englishShort": "EN",
  "admin.hiring.candidates.view360": "360°-Ansicht öffnen",
  "admin.hiring.candidates.auditNote":
    "Zugriff wird protokolliert: Jede Suche und jedes Profil wird im Audit-Log für Trust & Safety aufgezeichnet.",

  "admin.hiring.candidateDetail.title": "Kandidaten-360°",
  "admin.hiring.candidateDetail.backToSearch": "Zurück zur Kandidatensuche",
  "admin.hiring.candidateDetail.profileTitle": "Profil",
  "admin.hiring.candidateDetail.factBackground": "Hintergrund",
  "admin.hiring.candidateDetail.factObjective": "Ziel",
  "admin.hiring.candidateDetail.factReadiness": "Bereitschaft",
  "admin.hiring.candidateDetail.factGerman": "Deutsch",
  "admin.hiring.candidateDetail.factEnglish": "Englisch",
  "admin.hiring.candidateDetail.factCity": "Stadt",
  "admin.hiring.candidateDetail.factNationality": "Nationalität",
  "admin.hiring.candidateDetail.factResidence": "Wohnsitzland",
  "admin.hiring.candidateDetail.factOptedInSince": "Interessiert seit",
  "admin.hiring.candidateDetail.minimisationNote":
    "Dies ist dasselbe reduzierte Profil, das Arbeitgeber sehen. E-Mail und Telefon bleiben im Benutzerverzeichnis mit eigenen Zugriffsrechten.",
  "admin.hiring.candidateDetail.introductionsTitle": "Kontaktverlauf",
  "admin.hiring.candidateDetail.introductionsHint":
    "Jeder Kontakt mit diesem Kandidaten — wer hat sich gemeldet, und was ist passiert.",
  "admin.hiring.candidateDetail.noIntroductionsTitle": "Noch keine Kontakte",
  "admin.hiring.candidateDetail.noIntroductionsBody":
    "Kein Arbeitgeber hat diesen Kandidaten über die Plattform kontaktiert.",
  "admin.hiring.candidateDetail.colEmployer": "Arbeitgeber",
  "admin.hiring.candidateDetail.colSource": "Quelle",
  "admin.hiring.candidateDetail.auditNote":
    "Das Öffnen dieses Profils wurde im Audit-Log aufgezeichnet.",

  "admin.hiring.introductions.title": "Kontakt-Pipeline",
  "admin.hiring.introductions.subtitle":
    "Alle Kontakte über alle Arbeitgeber — für Streitfälle, Trust & Safety und Einstellungsbestätigung.",
  "admin.hiring.introductions.filterAria": "Nach Status filtern",
  "admin.hiring.introductions.listTitle": "Alle Kontakte",
  "admin.hiring.introductions.listHint": "{count} Kontakte",
  "admin.hiring.introductions.emptyTitle": "Keine Kontakte gefunden",
  "admin.hiring.introductions.emptyBody":
    "Keine Kontakte entsprechen diesem Filter. Kontakte erscheinen hier, wenn Arbeitgeber Kandidaten anschreiben.",
  "admin.hiring.introductions.colEmployer": "Arbeitgeber",
  "admin.hiring.introductions.colSource": "Quelle",
  "admin.hiring.introductions.source.contact_request": "Kontaktanfrage",
  "admin.hiring.introductions.source.direct_message": "Direktnachricht",
  "admin.hiring.introductions.hasNote": "Mit Admin-Notiz",
  "admin.hiring.introductions.detailTitle": "Kontakt",
  "admin.hiring.introductions.feeStatus.none": "Keine Gebühr",
  "admin.hiring.introductions.feeStatus.pending": "Gebühr ausstehend",
  "admin.hiring.introductions.feeStatus.invoiced": "In Rechnung gestellt",
  "admin.hiring.introductions.feeStatus.paid": "Bezahlt",
  "admin.hiring.introductions.feeStatus.waived": "Erlassen",
  "admin.hiring.introductions.messageTitle": "Erste Nachricht",
  "admin.hiring.introductions.privacyNote":
    "Die privaten Notizen des Arbeitgebers werden hier nie angezeigt — bei Streitfällen zählt der Nachrichtenverlauf, nicht private Notizen. Es wird keine Zahlung eingezogen.",
  "admin.hiring.introductions.noteLabel": "Admin-Notiz (nur Super-Admin)",
  "admin.hiring.introductions.noteHint":
    "z. B. telefonisch mit dem Arbeitgeber bestätigt. Nur für Admins sichtbar — der Anfang des künftigen Abrechnungsworkflow.",
  "admin.hiring.introductions.notePlaceholder": "Aufsichtsnotiz hinzufügen…",
  "admin.hiring.introductions.saveNote": "Notiz speichern",
  "admin.hiring.introductions.noteSaved": "Notiz gespeichert",

  // Invite centre extensions (ADR 0017 D3)
  "admin.employerInvites.funnelAria": "Einladungs-Status-Trichter",
  "admin.employerInvites.modeAria": "Einladungsmodus",
  "admin.employerInvites.modeSingle": "Einzeleinladung",
  "admin.employerInvites.modeBulk": "Masseneinladung",
  "admin.employerInvites.bulkEmails": "E-Mail-Adressen",
  "admin.employerInvites.bulkEmailsHint": "Eine E-Mail pro Zeile, bis zu 100 auf einmal.",
  "admin.employerInvites.bulkEmailsPlaceholder": "erste@firma.de\nzweite@firma.de",
  "admin.employerInvites.personalisedMessage": "Persönliche Notiz (optional)",
  "admin.employerInvites.personalisedMessageHint":
    "Wird in der Einladungs-E-Mail über dem Anmeldelink eingefügt.",
  "admin.employerInvites.personalisedMessagePlaceholder":
    "z. B. Wir haben uns auf dem Berliner Hiring-Treff gesehen — willkommen!",
  "admin.employerInvites.autoVerify": "Arbeitgeber bei Beitritt verifizieren",
  "admin.employerInvites.autoVerifyHint":
    "Wenn aktiviert, gilt der Arbeitgeber nach Annahme der Einladung als verifiziert — die Admin-Einladung zählt als Verifizierung.",
  "admin.employerInvites.createBulk": "Einladungslinks erstellen",
  "admin.employerInvites.bulkDone": "{count} Einladungen erstellt",
  "admin.employerInvites.bulkResultsTitle": "Ergebnisse",
  "admin.employerInvites.bulkStatus.created": "Erstellt",
  "admin.employerInvites.bulkStatus.skipped-duplicate": "Übersprungen — existiert bereits",
  "admin.employerInvites.bulkStatus.failed": "Fehlgeschlagen",
};

export default messages;
