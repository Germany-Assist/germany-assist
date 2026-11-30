const messages = {
    "client.dashboard.loading": "Dein Dashboard wird geladen…",
    "client.dashboard.skipToContent": "Zum Dashboard-Inhalt springen",
    "client.dashboard.openMenu": "Navigationsmenü öffnen",
    "client.dashboard.eyebrow": "Dashboard",
    "client.dashboard.backToSite": "Zurück zur Hauptseite",
    "client.dashboard.mainSite": "Hauptseite",
    "client.dashboard.openProfile": "Dein Kontoprofil öffnen",
    "client.dashboard.notificationsUnread":
      "Benachrichtigungen, {count} ungelesen",
    "client.dashboard.accountFallback": "Konto",

    "client.sidebar.navigation": "Dashboard-Navigation",
    "client.sidebar.sections": "Dashboard-Bereiche",
    "client.sidebar.closeMenu": "Navigationsmenü schließen",
    "client.sidebar.collapseMenu": "Menü {label} einklappen",
    "client.sidebar.expandMenu": "Menü {label} ausklappen",
    "client.sidebar.account": "Konto & Profil",
    "client.sidebar.member": "Mitglied",
    "client.sidebar.logout": "Abmelden",

    "client.status.active": "Aktiv",
    "client.status.pending": "Ausstehend",
    "client.status.pendingCompletion": "Wartet auf Abschluss",
    "client.status.completed": "Abgeschlossen",
    "client.status.cancelled": "Storniert",
    "client.status.paid": "Bezahlt",
    "client.status.inReview": "In Prüfung",
    "client.status.open": "Offen",
    "client.status.resolved": "Geklärt",
    "client.status.rejected": "Abgelehnt",
    "client.status.approved": "Genehmigt",
    "client.status.unknown": "Unbekannt",

    "client.role.client": "Kunde",
    "client.role.provider": "Dienstleister",
    "client.role.admin": "Admin",
    "client.role.superAdmin": "Super-Admin",

    "client.common.refresh": "Aktualisieren",
    "client.common.viewService": "Leistung ansehen",
    "client.common.disputeCentre": "Streitfälle",
    "client.common.notProvided": "Nicht angegeben",

    "client.ui.emptyTitle": "Noch nichts vorhanden",
    "client.ui.pagination": "Seitennavigation",
    "client.ui.pageOf": "Seite {page} von {total}",
    "client.ui.previous": "Zurück",
    "client.ui.next": "Weiter",
    "client.ui.avatarAlt": "Profilbild von {name}",
    "client.ui.profilePhoto": "Profilbild",
    "client.ui.loading": "Wird geladen",
    "client.ui.permissionError":
      "Du hast keine Berechtigung, das hier anzusehen.",
    "client.ui.notFound": "Wir konnten nicht finden, was du gesucht hast.",
    "client.ui.justNow": "gerade eben",
    "client.ui.minutesAgo": "vor {count} Min.",
    "client.ui.hoursAgo": "vor {count} Std.",
    "client.ui.daysAgo": "vor {count} T.",

    "client.disputeReason.serviceNotDelivered":
      "Die Leistung wurde nicht erbracht",
    "client.disputeReason.poorQuality":
      "Die Lieferung entspricht nicht der vereinbarten Qualität",
    "client.disputeReason.lateDelivery": "Die Lieferung war verspätet",
    "client.disputeReason.other": "Sonstiges",
    "client.disputeReason.generic": "Streitfall",

    "client.resolution.buyerWon": "Käufer hat recht bekommen",
    "client.resolution.providerWon": "Dienstleister hat recht bekommen",

    "client.orders.title": "Deine Bestellungen",
    "client.orders.description":
      "Öffne eine Bestellung, um Details zu sehen, den Dienstleister zu kontaktieren oder einen Streitfall zu eröffnen, wenn etwas schiefgelaufen ist.",
    "client.orders.searchLabel": "Geladene Bestellungen durchsuchen",
    "client.orders.searchPlaceholder": "Geladene Bestellungen durchsuchen",
    "client.orders.searchHint":
      "Die Suche umfasst nur die Bestellungen, die auf dieser Seite geladen sind ({count}).",
    "client.orders.status": "Status",
    "client.orders.allStatuses": "Alle Status",
    "client.orders.serviceType": "Leistungsart",
    "client.orders.allTypes": "Alle Arten",
    "client.orders.oneTime": "Einmalige Leistung",
    "client.orders.timeline": "Laufende Leistung",
    "client.orders.onlyDisputed": "Nur strittige",
    "client.orders.clearFilters": "Filter zurücksetzen",
    "client.orders.updating": "Ergebnisse werden aktualisiert…",
    "client.orders.shownTotal": "{shown} angezeigt · {total} gesamt",
    "client.orders.loading": "Bestellungen werden geladen",
    "client.orders.emptyTitle": "Noch keine Bestellungen",
    "client.orders.emptySearchTitle":
      "Keine Bestellungen passen zu dieser Suche",
    "client.orders.emptyBody":
      "Wenn du eine Leistung kaufst, erscheinen die Bestellung und ihr Fortschritt hier.",
    "client.orders.emptySearchBody":
      "Lösche die Suche oder wähle einen anderen Filter, um deine geladenen Bestellungen zu sehen.",
    "client.orders.clearSearchFilters": "Suche und Filter zurücksetzen",
    "client.orders.timelineShort": "Laufend",
    "client.orders.oneTimeShort": "Einmalig",
    "client.orders.serviceOrder": "Leistungsbestellung",
    "client.orders.orderNumber": "Bestellung {id}",
    "client.orders.ordered": "Bestellt",
    "client.orders.lastUpdate": "Letzte Aktualisierung",
    "client.orders.disputeStatus": "Streitfall-Status:",
    "client.orders.viewDetails": "Details ansehen",
    "client.orders.conversation": "Unterhaltung",
    "client.orders.pagination": "Seitennavigation der Bestellungen",
    "client.orders.sortedNewest":
      "Bestellungen sind nach dem neuesten Datum sortiert.",
    "client.orders.loadError": "Deine Bestellungen konnten nicht geladen werden.",
    "client.orders.disputeOpened": "Dein Streitfall wurde eröffnet.",
    "client.orders.disputeOpenError": "Der Streitfall konnte nicht eröffnet werden.",
    "client.orders.disputeItem": "Bestellung {id}",

    "client.orderDetail.loadingTitle": "Bestelldetails",
    "client.orderDetail.loadingDescription": "Diese Bestellung wird geladen…",
    "client.orderDetail.loading": "Bestellung wird geladen",
    "client.orderDetail.notFoundError":
      "Wir konnten diese Bestellung nicht finden.",
    "client.orderDetail.notFoundDescription":
      "Diese Bestellung existiert nicht oder ist nicht mehr verfügbar.",
    "client.orderDetail.forbiddenDescription":
      "Diese Bestellung gehört zu einem anderen Konto. Du hast keine Berechtigung, sie anzusehen.",
    "client.orderDetail.loadError":
      "Diese Bestellung konnte nicht geladen werden.",
    "client.orderDetail.back": "Zurück zu den Bestellungen",
    "client.orderDetail.deniedTitle": "Kein Zugriff auf die Bestellung",
    "client.orderDetail.notFoundTitle": "Bestellung nicht gefunden",
    "client.orderDetail.deniedDescription":
      "Du hast keine Berechtigung, diese Bestellung zu öffnen.",
    "client.orderDetail.notFoundPageDescription":
      "Die Bestellung wurde möglicherweise entfernt oder der Link ist falsch.",
    "client.orderDetail.accessDenied": "Zugriff verweigert",
    "client.orderDetail.unavailable": "Bestellung nicht verfügbar",
    "client.orderDetail.purchasedOn": "Gekauft am {date}",
    "client.orderDetail.openTimeline": "Zeitplan öffnen",
    "client.orderDetail.goConversation": "Zur Unterhaltung",
    "client.orderDetail.info": "Bestellinformationen",
    "client.orderDetail.orderId": "Bestellnummer",
    "client.orderDetail.currency": "Währung",
    "client.orderDetail.created": "Erstellt",
    "client.orderDetail.lastUpdated": "Zuletzt aktualisiert",
    "client.orderDetail.timelineRef": "Zeitplan-Referenz",
    "client.orderDetail.people": "Personen",
    "client.orderDetail.client": "Kunde",
    "client.orderDetail.provider": "Dienstleister",
    "client.orderDetail.clientMissing":
      "Zu dieser Bestellung sind keine Kundendaten hinterlegt.",
    "client.orderDetail.providerMissing":
      "Die Kontaktdaten des Dienstleisters sind in dieser Bestellansicht nicht enthalten. Nutze die Unterhaltung, um ihn zu erreichen.",
    "client.orderDetail.dispute": "Streitfall",
    "client.orderDetail.disputeDescription":
      "Eröffne nur dann einen Streitfall, wenn die Leistung nicht der Vereinbarung entsprach.",
    "client.orderDetail.readDispute":
      "Den vollständigen Streitfall und die Antwort des Dienstleisters lesen",
    "client.orderDetail.opened": "Eröffnet am {date}",
    "client.orderDetail.lastUpdateInline": " · Letzte Aktualisierung {date}",
    "client.orderDetail.noDispute":
      "Für diese Bestellung ist kein Streitfall offen. Wenn die Lieferung nicht der Vereinbarung entspricht, kannst du hier einen eröffnen.",
    "client.orderDetail.disputeWindow":
      "Streitfälle können eröffnet werden, solange eine Bestellung aktiv ist oder auf den Abschluss wartet. Diese Bestellung ist {status}.",
    "client.orderDetail.unknown": "Unbekannt",
    "client.orderDetail.notActive": "nicht aktiv",

    "client.disputes.description":
      "Verfolge deine eröffneten Streitfälle, lies die Antwort des Dienstleisters und storniere einen offenen Streitfall, wenn du ihn nicht mehr brauchst.",
    "client.disputes.showingForOrder":
      "Streitfälle zur Bestellung {id} werden angezeigt.",
    "client.disputes.showAll": "Alle Streitfälle anzeigen",
    "client.disputes.filterAria": "Streitfälle nach Status filtern",
    "client.disputes.all": "Alle",
    "client.disputes.loading": "Streitfälle werden geladen",
    "client.disputes.count": "Streitfälle: {count}",
    "client.disputes.awaiting":
      " · {count} warten auf dieser Seite auf eine Aktion",
    "client.disputes.emptyFilteredTitle":
      "Keine Streitfälle passen zu dieser Ansicht",
    "client.disputes.emptyTitle": "Keine Streitfälle",
    "client.disputes.emptyFilteredBody":
      "Wähle einen anderen Statusfilter oder zeige alle Streitfälle an.",
    "client.disputes.emptyBody":
      "Wenn bei einer Bestellung etwas schiefgeht, kannst du auf der Bestelldetailseite einen Streitfall eröffnen.",
    "client.disputes.goOrders": "Zu deinen Bestellungen",
    "client.disputes.viewOrder": "Bestellung {id} ansehen",
    "client.disputes.opened": "Eröffnet",
    "client.disputes.lastUpdate": "Letzte Aktualisierung",
    "client.disputes.order": "Bestellung",
    "client.disputes.status": "Status",
    "client.disputes.providerResponse": "Antwort des Dienstleisters",
    "client.disputes.noResponse":
      "Der Dienstleister hat noch nicht geantwortet.",
    "client.disputes.noDescription": "Es wurde keine Beschreibung angegeben.",
    "client.disputes.cancelConfirm":
      "Diesen Streitfall stornieren? Das kann nicht rückgängig gemacht werden.",
    "client.disputes.cancelYes": "Ja, Streitfall stornieren",
    "client.disputes.cancelKeep": "Streitfall behalten",
    "client.disputes.cancel": "Streitfall stornieren",
    "client.disputes.cancelledNotice":
      "Der Streitfall wurde storniert. Die Bestellung kann normal weiterlaufen.",
    "client.disputes.cancelError":
      "Dieser Streitfall konnte nicht storniert werden.",
    "client.disputes.loadError":
      "Deine Streitfälle konnten nicht geladen werden.",
    "client.disputes.pagination": "Seitennavigation der Streitfälle",

    "client.messages.description":
      "Sprich direkt mit deinem Dienstleister. Ungelesene Nachrichten bleiben markiert, bis du die Unterhaltung öffnest.",
    "client.messages.listAria": "Unterhaltungen",
    "client.messages.searchLabel": "Unterhaltungen durchsuchen",
    "client.messages.searchPlaceholder": "Unterhaltungen durchsuchen",
    "client.messages.listLoading": "Unterhaltungen werden geladen",
    "client.messages.listUnavailable": "Unterhaltungen nicht verfügbar",
    "client.messages.loadError":
      "Deine Unterhaltungen konnten nicht geladen werden.",
    "client.messages.noMatchTitle": "Keine passenden Unterhaltungen",
    "client.messages.noConversationsTitle": "Noch keine Unterhaltungen",
    "client.messages.noMatchBody":
      "Versuche einen anderen Namen oder eine andere E-Mail-Adresse.",
    "client.messages.noConversationsBody":
      "Wenn du einen Dienstleister über eine Bestellung kontaktierst, erscheint die Unterhaltung hier.",
    "client.messages.goOrders": "Zu deinen Bestellungen",
    "client.messages.conversation": "Konversationsverlauf",
    "client.messages.noMessagesPreview": "Noch keine Nachrichten",
    "client.messages.selectTitle": "Wähle eine Unterhaltung",
    "client.messages.selectBody":
      "Wähle eine Unterhaltung aus der Liste, um sie zu lesen und zu antworten.",
    "client.messages.back": "Zurück zu den Unterhaltungen",
    "client.messages.serviceProvider": "Dienstleister",
    "client.messages.orderConversation": "Unterhaltung zur Bestellung",
    "client.messages.refreshThread": "Unterhaltung aktualisieren",
    "client.messages.threadUnavailable": "Unterhaltung nicht verfügbar",
    "client.messages.threadLoading": "Nachrichten werden geladen",
    "client.messages.noMessagesTitle": "Noch keine Nachrichten",
    "client.messages.noMessagesBody":
      "Sende die erste Nachricht, um die Unterhaltung zu beginnen.",
    "client.messages.seen": "Gelesen",
    "client.messages.sent": "Gesendet",
    "client.messages.messageLabel": "Nachricht",
    "client.messages.placeholder": "Nachricht schreiben…",
    "client.messages.hint":
      "{count}/1000 · Enter zum Senden, Umschalt + Enter für eine neue Zeile",
    "client.messages.send": "Senden",
    "client.messages.threadError":
      "Diese Unterhaltung konnte nicht geöffnet werden.",
    "client.messages.sendError": "Deine Nachricht konnte nicht gesendet werden.",
    "client.messages.notFound":
      "Für „{value}“ wurde keine Unterhaltung gefunden. Wähle eine Unterhaltung aus der Liste oder beginne eine über eine Bestellung.",
    "client.messages.disclaimer":
      "Nachrichten werden an die andere Person in dieser Unterhaltung zugestellt. Halte Zahlungen und Bestelländerungen im Streitfallverfahren der Bestellung, damit es einen Nachweis gibt.",

    "client.favorites.loadingDescription":
      "Deine gespeicherten Leistungen werden geladen…",
    "client.favorites.loading": "Gespeicherte Leistungen werden geladen",
    "client.favorites.unavailable":
      "Gespeicherte Leistungen nicht verfügbar",
    "client.favorites.loadError": "Dein Konto konnte nicht geladen werden.",
    "client.favorites.description":
      "Leistungen, die du gemerkt hast. Das Entfernen betrifft nur diese Liste.",
    "client.favorites.removeFailed":
      "Diese Leistung konnte nicht entfernt werden. Versuche es erneut.",
    "client.favorites.removed":
      "„{title}“ wurde aus deinen gespeicherten Leistungen entfernt.",
    "client.favorites.removeError":
      "Diese Leistung konnte nicht entfernt werden.",
    "client.favorites.signInTitle":
      "Melde dich an, um gespeicherte Leistungen zu sehen",
    "client.favorites.signInBody":
      "Deine gespeicherten Leistungen werden mit deinem Konto gespeichert.",
    "client.favorites.signIn": "Anmelden",
    "client.favorites.emptyTitle": "Noch keine gespeicherten Leistungen",
    "client.favorites.emptyBody":
      "Wenn du eine Leistung findest, die dir gefällt, speichere sie, um sie später zu vergleichen.",
    "client.favorites.count": "Gespeicherte Leistungen: {count}",
    "client.favorites.savedService": "Gespeicherte Leistung",
    "client.favorites.noDescription":
      "Für diese Leistung ist keine Beschreibung verfügbar.",
    "client.favorites.remove": "Entfernen",
    "client.favorites.footerQuestion": "Suchst du etwas Neues?",
    "client.favorites.footerLink": "Alle Leistungen durchsuchen",

    "client.profile.title": "Dein Profil",
    "client.profile.loadingDescription": "Deine Kontodaten werden geladen…",
    "client.profile.loading": "Profil wird geladen",
    "client.profile.unavailable": "Profil nicht verfügbar",
    "client.profile.loadError": "Dein Profil konnte nicht geladen werden.",
    "client.profile.noDataTitle": "Keine Profildaten",
    "client.profile.noDataBody":
      "Wir konnten deine Kontodaten nicht finden. Lade die Seite neu oder melde dich erneut an.",
    "client.profile.description":
      "Das sind die Kontodaten, die Germany Assist für deine Bestellungen und Nachrichten verwendet.",
    "client.profile.imageTypeError":
      "Wähle eine Bilddatei (JPEG, PNG oder WebP).",
    "client.profile.imageSizeError": "Das Bild darf höchstens 5 MB groß sein.",
    "client.profile.uploadMissingUrl":
      "Beim Hochladen wurde keine Bild-URL zurückgegeben.",
    "client.profile.uploadSuccess": "Dein Profilbild wurde aktualisiert.",
    "client.profile.uploadError":
      "Das Foto konnte nicht hochgeladen werden. Versuche es erneut.",
    "client.profile.verificationSent":
      "Bestätigungs-E-Mail an {email} gesendet.",
    "client.profile.verificationError":
      "Die Bestätigungs-E-Mail konnte nicht gesendet werden.",
    "client.profile.uploading": "Wird hochgeladen…",
    "client.profile.changePhoto": "Foto ändern",
    "client.profile.photoHint": "JPEG, PNG oder WebP, bis zu 5 MB.",
    "client.profile.yourAccount": "Dein Konto",
    "client.profile.noEmail": "Keine E-Mail-Adresse hinterlegt",
    "client.profile.emailVerified": "E-Mail bestätigt",
    "client.profile.emailNotVerified": "E-Mail nicht bestätigt",
    "client.profile.verifyPrompt":
      "Bestätige deine E-Mail-Adresse, damit wir dir Updates zu Bestellungen und Streitfällen senden können.",
    "client.profile.resend": "Bestätigungs-E-Mail erneut senden",
    "client.profile.accountDetails": "Kontodaten",
    "client.profile.dob": "Geburtsdatum",
    "client.profile.accountType": "Kontotyp",
    "client.profile.emailVerification": "E-Mail-Bestätigung",
    "client.profile.notVerified": "Nicht bestätigt",
    "client.profile.savedServicesCount": "Gespeicherte Leistungen ({count})",
    "client.profile.manage": "Verwalten",
    "client.profile.nothingSaved": "Noch nichts gespeichert",
    "client.profile.nothingSavedBody":
      "Speichere eine Leistung auf ihrer Seite, um sie später hier zu finden.",
    "client.profile.usefulLinks": "Nützliche Links",
    "client.profile.usefulLinksDescription":
      "Alles Weitere in deinem Kundenkonto.",
    "client.profile.managedBySupport":
      "Profildaten werden vom Germany Assist Support verwaltet. Kontaktiere den Support, wenn etwas nicht stimmt.",

    "client.general.description":
      "Hier siehst du, was bei deinen Umzugsleistungen passiert.",
    "client.general.descriptionLive":
      "Hier siehst du, was bei deinen Umzugsleistungen passiert. Alles unten stammt aus deinem Live-Konto.",
    "client.general.loadingOverview": "Deine Übersicht wird geladen",
    "client.general.loadErrorDescription":
      "Wir konnten deine Übersicht gerade nicht laden.",
    "client.general.unavailable": "Übersicht nicht verfügbar",
    "client.general.checkConnection":
      "Prüfe deine Verbindung und versuche es erneut.",
    "client.general.partialError":
      "Einige Bereiche konnten nicht aktualisiert werden. Die mit „—“ angezeigten Werte sind gerade nicht verfügbar.",
    "client.general.orderOverviewAria": "Bestellübersicht",
    "client.general.activeHint": "In Bearbeitung oder wartet auf Abschluss",
    "client.general.completedOrders": "Abgeschlossene Bestellungen",
    "client.general.completedHint": "Beendete Leistungen",
    "client.general.affected": "Betroffene Bestellungen: {count}",
    "client.general.noAffected": "Keine Bestellungen betroffen",
    "client.general.unreadMessages": "Ungelesene Nachrichten",
    "client.general.unreadHint": "Aus deinen Unterhaltungen mit Dienstleistern",
    "client.general.nextActions": "Nächste Schritte",
    "client.general.nextActionsDescription":
      "Das Nützlichste, was du jetzt tun kannst.",
    "client.general.caughtUp": "Du bist auf dem neuesten Stand",
    "client.general.caughtUpBody":
      "Es gibt keine Streitfälle, ungelesenen Nachrichten oder Bestellungen, die auf dich warten.",
    "client.general.openDisputeForOrder":
      "Streitfall für Bestellung {id} eröffnen",
    "client.general.reasonPrefix": "Grund: {reason}",
    "client.general.awaitingCompletion":
      "{service} wartet auf den Abschluss",
    "client.general.unreadMessagesCount":
      "Ungelesene Nachrichten: {count}",
    "client.general.continueConversation":
      "Setze die Unterhaltung mit deinem Dienstleister fort.",
    "client.general.openMessages": "Nachrichten öffnen",
    "client.general.accountGlance": "Konto im Überblick",
    "client.general.emailStatus": "E-Mail-Status",
    "client.general.recentNotifications": "Neueste Benachrichtigungen",
    "client.general.noNotifications": "Keine Benachrichtigungen",
    "client.general.notificationsBody":
      "Updates zu Bestellungen und Streitfällen erscheinen hier.",
    "client.general.quickLinksDescription":
      "Springe zu den Bereichen deines Kontos, die du am meisten nutzt.",
    "client.general.allOrders": "Alle Bestellungen",
    "client.general.upcomingEvents": "Kommende Events",
    "client.general.eventWhen": "{date} um {time}",
    "client.general.eventsDescription":
      "Kostenlose Live-Sitzungen des Germany Assist Teams.",
    "client.general.there": "du",
    "client.general.defaultOrder": "Deine Bestellung",

    "client.events.subtitle":
      "Kostenlose Live-Sitzungen des Germany Assist Teams. Frühere Sitzungen findest du in deiner Event-Bibliothek.",
    "client.events.loading": "Events werden geladen…",
    "client.events.emptyTitle": "Keine kommenden Events",
    "client.events.emptyBody":
      "Neue kostenlose Sitzungen erscheinen hier, sobald das Germany Assist Team sie veröffentlicht.",
    "client.events.upcoming": "Kommend",
    "client.events.free": "Kostenlos",
    "client.events.details": "Details",
    "client.events.closed": "Geschlossen",
    "client.events.register": "Anmelden",
    "client.events.alwaysRecorded": "Immer aufgezeichnet",
    "client.events.host": "Gastgeber",
    "client.events.registrationDeadline": "Anmeldefrist",
    "client.events.capacity": "Kapazität",
    "client.events.notes": "Hinweise",
    "client.events.registrationOpen": "Anmeldung offen",
    "client.events.registrationClosed": "Anmeldung geschlossen",
    "client.events.registerNow": "Jetzt anmelden",

    "client.notifications.title": "Benachrichtigungen",
    "client.notifications.description":
      "Updates zu Bestellungen, Streitfällen und deinem Konto. Öffne eine Benachrichtigung, um direkt zur passenden Seite zu springen.",
    "client.notifications.markAll": "Alle als gelesen markieren",
    "client.notifications.show": "Anzeigen:",
    "client.notifications.filterAria": "Benachrichtigungen filtern",
    "client.notifications.all": "Alle",
    "client.notifications.unread": "Ungelesen",
    "client.notifications.unreadOnPage":
      "Ungelesen auf dieser Seite: {count}",
    "client.notifications.loading": "Benachrichtigungen werden geladen",
    "client.notifications.emptyTitle": "Noch keine Benachrichtigungen",
    "client.notifications.emptyUnreadBody":
      "Es gibt gerade keine ungelesenen Benachrichtigungen.",
    "client.notifications.emptyBody":
      "Updates zu Bestellungen, Streitfällen und deinem Konto erscheinen hier.",
    "client.notifications.viewAll": "Alle Benachrichtigungen ansehen",
    "client.notifications.read": "Gelesen",
    "client.notifications.open": "Öffnen",
    "client.notifications.markRead": "Als gelesen markieren",
    "client.notifications.pagination":
      "Seitennavigation der Benachrichtigungen",
    "client.notifications.loadError":
      "Deine Benachrichtigungen konnten nicht geladen werden.",
    "client.notifications.markReadError":
      "Diese Benachrichtigung konnte nicht als gelesen markiert werden.",
    "client.notifications.markAllSuccess":
      "Alle Benachrichtigungen sind als gelesen markiert.",
    "client.notifications.markAllError":
      "Die Benachrichtigungen konnten nicht als gelesen markiert werden.",

    "client.table.service": "Leistung",
    "client.table.client": "Kunde",
    "client.table.orderId": "Bestellnummer",
    "client.table.date": "Datum",
    "client.table.due": "Fällig",
    "client.table.amount": "Betrag",
    "client.table.action": "Aktion",
    "client.table.message": "Nachricht",
    "client.table.searchOrders": "Bestellungen durchsuchen…",
    "client.table.filter": "Filtern",
    "client.table.export": "Exportieren",
    "client.table.review": "Prüfen",
    "client.table.new": "NEU",
    "client.table.noOrders": "Keine Bestellungen gefunden",
    "client.table.all": "Alle",
    "client.table.noPendingOrders": "Keine ausstehenden Bestellungen",
    "client.table.allPending": "Alle {count} ausstehenden →",
    "client.table.noActivity": "Keine neue Aktivität",
    "client.table.processing": "Wird verarbeitet…",
    "client.table.search": "Suchen…",
    "client.table.page": "Seite {page} / {total}",
    "client.table.previousPage": "Vorherige Seite",
    "client.table.nextPage": "Nächste Seite",
    "client.table.noRecords": "Keine Einträge gefunden",
    "client.table.view": "Ansehen",
    "client.table.noNotifications": "Keine Benachrichtigungen gefunden",
    "client.table.selectAllNotifications":
      "Alle Benachrichtigungen auswählen",
    "client.table.selectNotification":
      "Benachrichtigung auswählen: {label}",
    "client.table.today": "Heute {time}",
    "client.table.yesterday": "Gestern {time}",

    "client.disputeModal.close": "Streitfall-Dialog schließen",
    "client.disputeModal.title": "Streitfall eröffnen",
    "client.disputeModal.intro":
      "Du eröffnest einen Streitfall zu {item}. Unser Team prüft deine Angaben.",
    "client.disputeModal.reason": "Hauptgrund",
    "client.disputeModal.selectReason": "Wähle einen Grund…",
    "client.disputeModal.description": "Ausführliche Beschreibung",
    "client.disputeModal.placeholder":
      "Bitte gib so viele Details wie möglich an…",
    "client.disputeModal.submit": "Streitfall einreichen",
    "client.disputeModal.itemFallback": "dieser Bestellung",

    "client.timelineModal.close": "Dialog schließen",
    "client.timelineModal.title": "Zeitplan hinzufügen",
    "client.timelineModal.subtitle": "Zeitplan & Kapazität",
    "client.timelineModal.batchLabel": "Batch-Bezeichnung",
    "client.timelineModal.labelPlaceholder": "z. B. Winter-Kohorte 2026",
    "client.timelineModal.price": "Preis",
    "client.timelineModal.capacity": "Kapazität",
    "client.timelineModal.capacityPlaceholder": "Max. Teilnehmende",
    "client.timelineModal.deadline": "Anmeldefrist",
    "client.timelineModal.startDate": "Startdatum",
    "client.timelineModal.endDate": "Enddatum",
    "client.timelineModal.create": "Zeitplan erstellen",
    "client.timelineModal.errorLabel": "Bezeichnung: 3–100 Zeichen",
    "client.timelineModal.errorPrice": "Preis: mindestens 1 €",
    "client.timelineModal.errorParticipants":
      "Mindestens 1 Teilnehmer/in",
    "client.timelineModal.errorStart":
      "Der Start muss nach der Anmeldefrist liegen",
    "client.timelineModal.errorEnd":
      "Das Ende muss nach dem Startdatum liegen",

    "client.variantsModal.title": "Neue Variante",
    "client.variantsModal.subtitle":
      "Preise und Lieferzeit pro Stufe festlegen",
    "client.variantsModal.tierName": "Stufenname",
    "client.variantsModal.placeholder": "z. B. Premium-Paket",
    "client.variantsModal.price": "Preis (€)",
    "client.variantsModal.days": "Tage",
    "client.variantsModal.deploy": "Variante veröffentlichen",
    "client.variantsModal.errorLabel":
      "Die Bezeichnung muss mindestens 3 Zeichen lang sein",
    "client.variantsModal.errorPrice": "Der Mindestpreis beträgt 1 €",
    "client.variantsModal.errorDays": "Mindestens 1 Tag erforderlich",

    "client.postModal.title": "Neuer Beitrag",
    "client.postModal.subtitle": "Öffentlicher Zeitplan",
    "client.postModal.prompt": "Woran denkst du?",
    "client.postModal.placeholder": "Beginne deine Geschichte zu schreiben...",
    "client.postModal.pin": "Diesen Beitrag anheften",
    "client.postModal.pinHint": "Oben in deinem Feed hervorheben",
    "client.postModal.share": "Im Zeitplan teilen",

    "client.simple.providerPortal": "Dienstleister-Portal",
    "client.simple.account": "Konto",
    "client.simple.myEvents": "Meine Events",
    "client.simple.clients": "Kunden",
    "client.simple.guide": "Leitfaden",
    "client.simple.profile": "Profil",
    "client.simple.verificationCentre": "Verifizierung",
    "client.simple.settings": "Einstellungen",
    "client.simple.help": "Hilfe",
    "client.simple.thisMonth": "Dieser Monat",
    "client.simple.lastMonth": "Letzter Monat",
    "client.simple.custom": "Benutzerdefiniert",
    "client.simple.pendingEarnings": "Ausstehende Einnahmen",
    "client.simple.vsLast": "{value} gegenüber dem Vormonat",
    "client.simple.inProgress": "In Bearbeitung",
    "client.simple.actionNeeded": "Aktion erforderlich",
    "client.simple.items": "Einträge: {count}",
    "client.simple.pendingOrders": "Ausstehende Bestellungen",
    "client.simple.pendingCount": "{count} ausstehend",
    "client.simple.statusBreakdown": "Statusübersicht",
  };

export default messages;
