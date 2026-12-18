const messages = {
  "admin.safety.title": "Trust & Safety",
  "admin.safety.tabs.signals": "Signal-Feed",
  "admin.safety.tabs.risk": "Risiko-Dashboard",
  "admin.safety.tabs.providers": "Anbieter-Risiko",
  "admin.safety.tabs.rules": "Alarmregeln",

  "admin.safety.common.loading": "Trust-&-Safety-Daten werden geladen…",
  "admin.safety.common.riskScore": "Risikowert",

  "admin.safety.signalType.contact_share": "Kontaktdaten geteilt",
  "admin.safety.signalType.payment_steering": "Zahlung außerhalb der Plattform",
  "admin.safety.signalType.cancellation_after_chat": "Stornierung nach Chat",
  "admin.safety.signalType.review_burst": "Bewertungsschub",
  "admin.safety.signalType.velocity_anomaly": "Geschwindigkeitsanomalie",
  "admin.safety.signalType.multi_account": "Mögliche Mehrfachkonten",
  "admin.safety.signalType.chargeback_spike": "Chargeback-Aktivität",
  "admin.safety.signalType.self_dealing": "Mögliches Eigenhandeln",

  "admin.safety.severity.low": "Niedrig",
  "admin.safety.severity.medium": "Mittel",
  "admin.safety.severity.high": "Hoch",
  "admin.safety.severity.critical": "Kritisch",

  "admin.safety.status.open": "Offen",
  "admin.safety.status.reviewing": "In Prüfung",
  "admin.safety.status.dismissed": "Abgelehnt",
  "admin.safety.status.confirmed": "Bestätigt",
  "admin.safety.status.escalated": "Eskaliert",

  "admin.safety.actions.review": "Prüfen",
  "admin.safety.actions.confirm": "Bestätigen",
  "admin.safety.actions.escalate": "Eskalieren",
  "admin.safety.actions.dismiss": "Abweisen",

  "admin.safety.signals.title": "Signal-Feed",
  "admin.safety.signals.subtitle":
    "Jedes erkannte Signal für verdächtige Aktivitäten, neueste zuerst. Signale speichern nur Verweise und berechnete Metadaten — niemals Nachrichteninhalte.",
  "admin.safety.signals.filterType": "Signaltyp",
  "admin.safety.signals.filterSeverity": "Schweregrad",
  "admin.safety.signals.filterStatus": "Status",
  "admin.safety.signals.clearFilters": "Filter zurücksetzen",
  "admin.safety.signals.emptyTitle": "Keine Signale passen zu diesen Filtern",
  "admin.safety.signals.emptyDescription":
    "Neue Signale erscheinen hier automatisch, sobald die Erkennung läuft. Setze die Filter zurück, um alle zu sehen.",
  "admin.safety.signals.entityLine": "{entityType} #{entityId}",
  "admin.safety.signals.kindLine": "Kategorie: {kind}",
  "admin.safety.signals.statusUpdated": "Signalstatus aktualisiert.",
  "admin.safety.signals.actionError": "Das Signal konnte nicht aktualisiert werden.",
  "admin.safety.signals.paginationLabel": "Signal-Seiten",

  "admin.safety.risk.title": "Risiko-Dashboard",
  "admin.safety.risk.subtitle":
    "Aggregiertes Risiko über Anbieter und Nutzer, alle 6 Stunden aus aktiven Signalen neu berechnet.",
  "admin.safety.risk.openSignals": "Offene Signale",
  "admin.safety.risk.openSignalsHint": "Warten auf Admin-Prüfung",
  "admin.safety.risk.flaggedProviders": "Markierte Anbieter",
  "admin.safety.risk.flaggedProvidersHint": "Mit aktivem Risikowert",
  "admin.safety.risk.flaggedUsers": "Markierte Nutzer",
  "admin.safety.risk.flaggedUsersHint": "Mit aktivem Risikowert",
  "admin.safety.risk.signals30d": "Signale (30 Tage)",
  "admin.safety.risk.signals30dHint": "Alle Schweregrade, alle Status",
  "admin.safety.risk.topProviders": "Riskanteste Anbieter",
  "admin.safety.risk.topProvidersHint":
    "Anbieter auswählen, um das Risikoprofil zu öffnen.",
  "admin.safety.risk.noFlaggedProviders":
    "Derzeit haben keine Anbieter einen Risikowert.",
  "admin.safety.risk.topUsers": "Riskanteste Nutzer",
  "admin.safety.risk.topUsersHint":
    "Konten mit der höchsten aktiven Signalgewichtung.",
  "admin.safety.risk.noFlaggedUsers": "Derzeit haben keine Nutzer einen Risikowert.",
  "admin.safety.risk.providerFallback": "Anbieter #{id}",
  "admin.safety.risk.userFallback": "Nutzer #{id}",
  "admin.safety.risk.signalCount": "{count} aktive Signale",
  "admin.safety.risk.volumeTrend": "Signalvolumen (30 Tage)",
  "admin.safety.risk.volumeTrendHint": "Erkannte Signale pro Tag.",
  "admin.safety.risk.noTrendData": "In diesem Zeitraum noch keine Signaldaten.",
  "admin.safety.risk.typeDistribution": "Signaltypen (30 Tage)",
  "admin.safety.risk.typeDistributionHint": "Wie oft jeder Signaltyp ausgelöst wurde.",
  "admin.safety.risk.cancellationLeaderboard": "Stornierungsrate-Rangliste",
  "admin.safety.risk.cancellationLeaderboardHint":
    "Anbieter mit mindestens 5 Bestellungen in den letzten 30 Tagen, höchste Stornierungsrate zuerst.",
  "admin.safety.risk.noCancellationData":
    "Noch kein Anbieter erreicht die Mindestbestellzahl.",
  "admin.safety.risk.cancellationRateLine": "{rate} % ({cancelled} von {total})",
  "admin.safety.risk.reviewVelocity": "Bewertungsgeschwindigkeit (24 Stunden)",
  "admin.safety.risk.reviewVelocityHint":
    "Anbieter mit den meisten Bewertungen in den letzten 24 Stunden.",
  "admin.safety.risk.noReviewVelocityData":
    "Keine Bewertungen in den letzten 24 Stunden.",
  "admin.safety.risk.reviewsIn24h": "{count} Bewertungen",
  "admin.safety.risk.enforcementNote":
    "Die Erkennung sperrt oder warnt niemanden automatisch — Maßnahmen bleiben manuelle Entscheidungen in der",
  "admin.safety.risk.enforcementLink": "Anbieter-Verwaltung",

  "admin.safety.provider.title": "Anbieter-Risikoprofil",
  "admin.safety.provider.subtitle":
    "Detailansicht eines Anbieters: zusammengesetzter Risikowert, Stornierungsverhalten, Bewertungsgeschwindigkeit und verknüpfte Konten.",
  "admin.safety.provider.searchLabel": "Anbieter-ID",
  "admin.safety.provider.searchPlaceholder": "z. B. 42",
  "admin.safety.provider.searchAction": "Profil öffnen",
  "admin.safety.provider.emptyTitle": "Anbieter suchen",
  "admin.safety.provider.emptyDescription":
    "Anbieter-ID eingeben oder einen Anbieter im Risiko-Dashboard auswählen.",
  "admin.safety.provider.notFoundTitle": "Anbieter nicht gefunden",
  "admin.safety.provider.unnamed": "Namenloser Anbieter",
  "admin.safety.provider.verified": "Verifiziert",
  "admin.safety.provider.manageLink": "Anbieter verwalten",
  "admin.safety.provider.compositeScore": "Zusammengesetzter Risikowert",
  "admin.safety.provider.scoreComputedAt":
    "{count} aktive Signale · berechnet {date}",
  "admin.safety.provider.noRiskScore":
    "Kein aktiver Risikowert — die nächste Neuberechnung läuft innerhalb von 6 Stunden.",
  "admin.safety.provider.cancellationTitle": "Stornierungsrate (30 Tage)",
  "admin.safety.provider.cancellationHint":
    "Im Vergleich zum Plattform-Durchschnitt für denselben Zeitraum.",
  "admin.safety.provider.cancellationProvider": "Dieser Anbieter",
  "admin.safety.provider.cancellationPlatform": "Plattform-Durchschnitt",
  "admin.safety.provider.cancellationCounts":
    "{cancelled} storniert von {total} Bestellungen · {providerCancelled} vom Anbieter storniert",
  "admin.safety.provider.reviewVelocityTitle":
    "Bewertungsgeschwindigkeit (14 Tage)",
  "admin.safety.provider.reviewVelocityHint":
    "Bewertungen pro Tag über alle Services.",
  "admin.safety.provider.noReviewVelocity":
    "Keine Bewertungen in den letzten 14 Tagen.",
  "admin.safety.provider.chatCancellationsTitle":
    "Chat-Stornierungs-Korrelation",
  "admin.safety.provider.chatCancellationsHint":
    "Bestellungen, die kurz nach Chat-Aktivität zur selben Bestellung storniert wurden.",
  "admin.safety.provider.noChatCancellations":
    "Keine Stornierungen nach Chat für diesen Anbieter erfasst.",
  "admin.safety.provider.chatCancellationLine":
    "Bestellung #{orderId} · {hours} Std. nach letzter Nachricht",
  "admin.safety.provider.linkedAccountsTitle": "Verknüpfte Konten",
  "admin.safety.provider.linkedAccountsHint":
    "Konten, die eine Browser-Kennung mit dem Team dieses Anbieters teilten.",
  "admin.safety.provider.noLinkedAccounts": "Keine verknüpften Konten erkannt.",
  "admin.safety.provider.linkedAccountLine":
    "Nutzer #{userId} · {count} Konten auf der geteilten Kennung",
  "admin.safety.provider.signalsTitle": "Aktuelle Signale",
  "admin.safety.provider.signalsHint":
    "Signale, die diesen Anbieter direkt oder über seine Bestellungen betreffen.",
  "admin.safety.provider.noSignals":
    "Keine Signale für diesen Anbieter erfasst.",

  "admin.safety.rules.title": "Alarmregeln",
  "admin.safety.rules.subtitle":
    "Schwellenwerte ohne Codeänderung anpassen. Änderungen gelten für den nächsten geplanten Lauf.",
  "admin.safety.rules.emptyTitle": "Keine Alarmregeln konfiguriert.",
  "admin.safety.rules.enabled": "Aktiviert",
  "admin.safety.rules.disabled": "Deaktiviert",
  "admin.safety.rules.enabledToggle": "Aktiviert",
  "admin.safety.rules.thresholdLabel": "Schwellenwert",
  "admin.safety.rules.thresholdHint.cancellation_rate":
    "Prozent stornierter Bestellungen innerhalb des Zeitfensters.",
  "admin.safety.rules.thresholdHint.post_chat_cancellation_window":
    "Stunden zwischen letzter Chat-Nachricht und Stornierung.",
  "admin.safety.rules.thresholdHint.review_burst":
    "Bewertungen für einen Anbieter innerhalb des Zeitfensters.",
  "admin.safety.rules.thresholdHint.signup_to_purchase_velocity":
    "Stunden zwischen Kontoerstellung und erster Bestellung.",
  "admin.safety.rules.thresholdHint.signup_to_review_velocity":
    "Stunden zwischen Kontoerstellung und erster Bewertung.",
  "admin.safety.rules.thresholdHint.chargeback_threshold":
    "Chargebacks für einen Anbieter innerhalb des Zeitfensters.",
  "admin.safety.rules.windowLabel": "Zeitfenster (Stunden)",
  "admin.safety.rules.windowHint": "Rückblickzeitraum für diese Regel.",
  "admin.safety.rules.channelsLabel": "Benachrichtigen über",
  "admin.safety.rules.channelInApp": "In-App",
  "admin.safety.rules.channelEmail": "E-Mail",
  "admin.safety.rules.save": "Regel speichern",
  "admin.safety.rules.saved": "Regel „{label}“ gespeichert.",
  "admin.safety.rules.saveError": "Die Regel konnte nicht gespeichert werden.",
};

export default messages;
