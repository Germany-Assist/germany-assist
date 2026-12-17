const messages = {
  "accountDeletion.section.title": "Gefahrenbereich",
  "accountDeletion.section.description":
    "Schließe dein Konto nach einer 14-tägigen Wartefrist und lasse es löschen. Dein Konto wird sofort deaktiviert, personenbezogene Daten werden nach der Wartefrist anonymisiert und Finanzunterlagen werden für gesetzliche Aufbewahrungspflichten pseudonymisiert aufbewahrt.",
  "accountDeletion.section.loading": "Status der Kontolöschung wird geprüft…",
  "accountDeletion.section.unavailable":
    "Die Kontolöschung ist vorübergehend nicht verfügbar.",
  "accountDeletion.section.unavailableHint":
    "Wir konnten deinen Status zur Kontolöschung nicht laden. Versuche es gleich noch einmal.",
  "accountDeletion.intro.warningTitle": "Bevor du dein Konto löschst",
  "accountDeletion.intro.warningBody":
    "Dieser Schritt kann nach Ablauf der 14-tägigen Wartefrist nicht rückgängig gemacht werden. Deine personenbezogenen Daten werden nach der Löschung anonymisiert; bestimmte Finanzunterlagen müssen gesetzlich pseudonymisiert aufbewahrt werden.",
  "accountDeletion.intro.bullet1":
    "Dein Konto wird sofort deaktiviert. Dein öffentliches Profil und deine Leistungen werden ausgeblendet; neue Bestellungen, Chats, Buchungen und Veranstaltungen werden blockiert.",
  "accountDeletion.intro.bullet2":
    "Du hast 14 Tage Zeit, es dir anders zu überlegen. Ein Widerruf während der Wartefrist stellt dein Konto sofort wieder her.",
  "accountDeletion.intro.bullet3":
    "Nach 14 Tagen anonymisieren wir deine personenbezogenen Daten. Finanzunterlagen wie Bestellungen, Rechnungen, Auszahlungen, Abhebungen und Streitfälle werden pseudonymisiert für gesetzliche Aufbewahrungspflichten aufbewahrt.",
  "accountDeletion.intro.bullet4":
    "Du kannst keine Löschung beantragen, solange ein verfügbares Guthaben, eine ausstehende Auszahlung, offene Bestellungen oder Streitfälle oder ungeklärte Organisationspflichten bestehen.",
  "accountDeletion.startButton": "Konto löschen",
  "accountDeletion.providerFinanceLink": "Finanzen öffnen",
  "accountDeletion.submittedNotice":
    "Kontolöschung geplant. Dein Konto ist jetzt deaktiviert; du kannst bis zum Löschdatum widerrufen.",
  "accountDeletion.cancelledNotice":
    "Kontolöschung widerrufen. Dein Konto ist wieder aktiv.",
  "accountDeletion.cancelButton": "Löschung widerrufen",
  "accountDeletion.cancelConfirmText":
    "Den Löschantrag jetzt widerrufen? Dein Konto wird sofort wiederhergestellt und dein Löschdatum wird entfernt.",
  "accountDeletion.cancelKeep": "Löschung beibehalten",
  "accountDeletion.cancelConfirm": "Ja, Löschung widerrufen",
  "accountDeletion.cancelling": "Löschung wird widerrufen…",
  "accountDeletion.admin.body":
    "Die Selbstbedienung zur Kontolöschung ist für Admin-Konten nicht verfügbar.",
  "accountDeletion.admin.hint":
    "Admin- und Super-Admin-Konten können den Selbstbedienungsprozess zur Löschung nicht nutzen. Das Entfernen eines Admin-Kontos erfordert ein manuelles, protokolliertes Verfahren durch einen Super-Admin oder das Operationsteam. Wende dich an deinen Super-Admin oder den Support, wenn ein Admin-Konto entfernt werden soll.",
  "accountDeletion.status.scheduled": "Löschung geplant",
  "accountDeletion.status.blocked":
    "Löschung blockiert — Handlung erforderlich",
  "accountDeletion.status.cancelled": "Löschung widerrufen",
  "accountDeletion.status.completed": "Löschung abgeschlossen",
  "accountDeletion.status.deletionDate": "Löschdatum und -uhrzeit",
  "accountDeletion.status.timeRemainingLabel": "Verbleibende Zeit",
  "accountDeletion.status.requestedAt": "Beantragt am",
  "accountDeletion.status.reason": "Grund",
  "accountDeletion.status.note": "Deine Notiz",
  "accountDeletion.status.scheduledBody":
    "Dein Konto ist jetzt deaktiviert. Du kannst dich weiterhin anmelden und bis zum Löschdatum widerrufen.",
  "accountDeletion.status.blockedNotice":
    "Die Löschung ist pausiert, bis die untenstehenden Blocker gelöst sind. Nach dem Lösen und erneuter Antragstellung beginnt die 14-tägige Wartefrist neu.",
  "accountDeletion.status.blockedReason": "Grund für die Blockierung",
  "accountDeletion.status.blockersTitle": "Aktuelle Blocker",
  "accountDeletion.status.resubmitButton":
    "Blocker lösen und erneut beantragen",
  "accountDeletion.status.completedBody":
    "Dieses Konto wurde gelöscht und anonymisiert. Finanzunterlagen bleiben für gesetzliche Aufbewahrungspflichten pseudonymisiert.",
  "accountDeletion.status.notAvailable": "Nicht verfügbar",
  "accountDeletion.status.dueSoon": "Die Löschung steht kurz bevor",
  "accountDeletion.status.localTimeHint":
    "Zeiten werden in deiner lokalen Zeitzone angezeigt.",
  "accountDeletion.reason.label": "Grund für die Löschung",
  "accountDeletion.reason.required": "Wähle einen Grund.",
  "accountDeletion.reason.noteLabel": "Zusätzliche Angaben",
  "accountDeletion.reason.noteOptional":
    "Optional — hilft uns, deine Erfahrung zu verstehen.",
  "accountDeletion.reason.noteRequired":
    "Erforderlich bei Auswahl von „Sonstiges“.",
  "accountDeletion.reason.notePlaceholder": "Erzähl uns, was passiert ist…",
  "accountDeletion.reason.sensitiveWarning":
    "Gib keine sensiblen Angaben wie Ausweisnummern, Gesundheitsdaten, Passwörter oder Zahlungsdaten an. Deine Notiz ist für Admins sichtbar und wird im Audit-Protokoll gespeichert.",
  "accountDeletion.reason.counter": "{count}/500 Zeichen",
  "accountDeletion.reason.noteRequiredError":
    "Beschreibe deinen Grund im Feld für zusätzliche Angaben.",
  "accountDeletion.reason.noteTooLong": "Verwende höchstens 500 Zeichen.",
  "accountDeletion.reason.no_longer_needed":
    "Ich brauche das Konto nicht mehr",
  "accountDeletion.reason.privacy_concern": "Datenschutzbedenken",
  "accountDeletion.reason.too_expensive": "Zu teuer",
  "accountDeletion.reason.switched_service":
    "Ich habe zu einem anderen Dienst gewechselt",
  "accountDeletion.reason.other": "Sonstiges",
  "accountDeletion.dialog.title": "Konto löschen",
  "accountDeletion.dialog.description":
    "Das dauert vier kurze Schritte. Nichts wird gelöscht, bis die 14-tägige Wartefrist endet.",
  "accountDeletion.dialog.close": "Dialog zur Kontolöschung schließen",
  "accountDeletion.dialog.precheckLoading":
    "Guthaben, Auszahlungen und offene Punkte werden geprüft…",
  "accountDeletion.dialog.submit": "Kontolöschung beantragen",
  "accountDeletion.dialog.submitting": "Antrag wird gesendet…",
  "accountDeletion.steps.ariaLabel": "Schritte der Kontolöschung",
  "accountDeletion.steps.progress": "Schritt {current} von {total}",
  "accountDeletion.step1.label": "Grund",
  "accountDeletion.step1.title": "Folgen und Grund",
  "accountDeletion.step1.description":
    "Lies, was passiert, bevor du fortfährst.",
  "accountDeletion.step2.label": "Blocker",
  "accountDeletion.step2.title": "Blocker und Guthaben klären",
  "accountDeletion.step2.description":
    "Der Server prüft Guthaben, Auszahlungen, offene Bestellungen und Streitfälle, bevor die Löschung geplant werden kann.",
  "accountDeletion.step3.label": "Bestätigen",
  "accountDeletion.step3.title": "Bestätigen und Identität prüfen",
  "accountDeletion.step3.description":
    "Gib den Bestätigungssatz ein, bestätige die Folgen und authentifiziere dich erneut.",
  "accountDeletion.step4.label": "Prüfen",
  "accountDeletion.step4.title": "Prüfen und absenden",
  "accountDeletion.step4.description":
    "Prüfe die Zusammenfassung. Die 14-tägige Wartefrist beginnt, sobald der Antrag angenommen ist.",
  "accountDeletion.blockers.clearTitle": "Keine Blocker gefunden",
  "accountDeletion.blockers.clearBody":
    "Du kannst mit der Bestätigung fortfahren.",
  "accountDeletion.blockers.amountLabel": "Betrag",
  "accountDeletion.blockers.openFinance": "Finanzen öffnen",
  "accountDeletion.blockers.checkAgain": "Erneut prüfen",
  "accountDeletion.blockers.availableBalance": "Verfügbares Guthaben",
  "accountDeletion.blockers.notEligible":
    "Eine Löschung ist für dieses Konto derzeit nicht möglich. Wende dich an den Support, wenn du Hilfe brauchst.",
  "accountDeletion.blockers.recentAuthLock":
    "Zu deiner Sicherheit bleibt die Löschung nach einer kürzlichen Sicherheitsänderung bis {date} gesperrt.",
  "accountDeletion.blockerMessages.available_balance":
    "Du hast noch ein verfügbares Guthaben. Hebe es ab oder gleiche es aus, bevor du dein Konto löschst.",
  "accountDeletion.blockerMessages.pending_withdrawal":
    "Eine Auszahlung wird noch bearbeitet. Warte, bis sie bezahlt wurde.",
  "accountDeletion.blockerMessages.open_orders":
    "Du hast {count} offene Bestellung(en). Warte, bis sie abgeschlossen, storniert oder erstattet sind.",
  "accountDeletion.blockerMessages.open_disputes":
    "Du hast {count} offene Streitfall/Streitfälle. Warte, bis sie gelöst sind.",
  "accountDeletion.blockerMessages.pending_earnings":
    "Du hast noch nicht abgerechnete Einnahmen. Warte auf die Abrechnung oder hebe sie zuerst ab.",
  "accountDeletion.blockerMessages.provider_org":
    "Deine Organisation hat noch Teammitglieder, aktive Leistungen oder aktive Events. Entferne, übertrage oder schließe sie zuerst.",
  "accountDeletion.blockerMessages.pending_request":
    "Für dieses Konto ist bereits eine Löschanfrage ausstehend.",
  "accountDeletion.blockerMessages.auth_change_lock":
    "Eine kürzliche Passwort- oder Zwei-Faktor-Änderung sperrt die Kontolöschung für 24 Stunden. Versuche es nach Ablauf der Sperre erneut.",
  "accountDeletion.blockerMessages.admin_not_eligible":
    "Administratorkonten können die Selbstlöschung nicht nutzen. Wende dich für ein manuelles, protokolliertes Verfahren an den Betrieb.",
  "accountDeletion.blockerMessages.missing_user":
    "Der Kontodatensatz konnte nicht gefunden werden.",
  "accountDeletion.blockers.unknown":
    "Dieser Punkt muss gelöst werden, bevor die Löschung geplant werden kann.",
  "accountDeletion.blockers.nextDisabled":
    "Löse alle Blocker oben, um fortzufahren.",
  "accountDeletion.blockers.finalBalanceTitle":
    "Auszahlung des Restguthabens möglich",
  "accountDeletion.blockers.finalBalanceBody":
    "Dein verfügbares Guthaben liegt unter dem Mindestbetrag von 50 € für eine reguläre Auszahlung. Du kannst eine Auszahlung des Restguthabens über den vollen Betrag beantragen. Die Löschung bleibt blockiert, bis diese Auszahlung als bezahlt markiert ist.",
  "accountDeletion.blockers.finalBalanceButton":
    "Auszahlung des Restguthabens beantragen",
  "accountDeletion.blockers.finalBalanceRequesting":
    "Auszahlung wird beantragt…",
  "accountDeletion.blockers.finalBalanceRequested":
    "Auszahlung des Restguthabens beantragt. Die Löschung bleibt blockiert, bis ein Admin die Auszahlung als bezahlt markiert.",
  "accountDeletion.blockers.finalBalanceError":
    "Die Auszahlung des Restguthabens konnte nicht beantragt werden. Versuche es erneut.",
  "accountDeletion.blockers.finalBalanceNoPayout":
    "Füge vor dem Antrag einer Auszahlung des Restguthabens deine Auszahlungsdaten unter Finanzen hinzu.",
  "accountDeletion.confirm.phrase": "MEIN KONTO LÖSCHEN",
  "accountDeletion.confirm.phraseTitle": "Bestätigungssatz eingeben",
  "accountDeletion.confirm.phraseHint":
    "Gib {phrase} genau ein, um zu bestätigen.",
  "accountDeletion.confirm.phraseLabel": "Bestätigungssatz",
  "accountDeletion.confirm.phraseMismatch":
    "Gib den Bestätigungssatz genau wie angezeigt ein.",
  "accountDeletion.confirm.ackTitle": "Bestätige, dass du verstehst",
  "accountDeletion.confirm.ackGrace":
    "Ich verstehe, dass vor der Löschung meines Kontos eine 14-tägige Wartefrist gilt.",
  "accountDeletion.confirm.ackDeactivation":
    "Ich verstehe, dass mein Konto sofort deaktiviert wird und neue Bestellungen, Chats, Buchungen und Veranstaltungen blockiert werden.",
  "accountDeletion.confirm.ackFinancial":
    "Ich verstehe, dass Finanzunterlagen wie Bestellungen, Rechnungen, Auszahlungen, Abhebungen und Streitfälle für gesetzliche Aufbewahrungspflichten pseudonymisiert aufbewahrt werden.",
  "accountDeletion.confirm.ackError":
    "Bestätige alle drei Aussagen, um fortzufahren.",
  "accountDeletion.confirm.reauthTitle":
    "Zur Bestätigung erneut authentifizieren",
  "accountDeletion.confirm.passwordLabel": "Aktuelles Passwort",
  "accountDeletion.confirm.passwordHint":
    "Bestätige dein aktuelles Kontopasswort.",
  "accountDeletion.confirm.passwordRequired":
    "Gib dein aktuelles Passwort ein.",
  "accountDeletion.confirm.emailCodeLabel": "E-Mail-Bestätigungscode",
  "accountDeletion.confirm.emailCodeHint":
    "Sende einen Einmalcode an deine E-Mail und gib ihn hier ein.",
  "accountDeletion.confirm.emailCodeRequired":
    "Gib den E-Mail-Bestätigungscode ein.",
  "accountDeletion.confirm.sendCode": "Code senden",
  "accountDeletion.confirm.sendingCode": "Code wird gesendet…",
  "accountDeletion.confirm.resendCode": "Neuen Code senden",
  "accountDeletion.confirm.codeSent":
    "Bestätigungscode an deine E-Mail gesendet.",
  "accountDeletion.confirm.codeSendError":
    "Der Bestätigungscode konnte nicht gesendet werden. Versuche es erneut.",
  "accountDeletion.confirm.totpLabel": "Authenticator-Code",
  "accountDeletion.confirm.totpHint":
    "Gib den 6-stelligen Code aus deiner Authenticator-App ein.",
  "accountDeletion.confirm.totpRequired":
    "Gib deinen Authenticator-Code ein.",
  "accountDeletion.confirm.totpFormat":
    "Gib den 6-stelligen Code aus deiner Authenticator-App ein.",
  "accountDeletion.review.summaryTitle": "Zusammenfassung des Antrags",
  "accountDeletion.review.reason": "Grund",
  "accountDeletion.review.note": "Zusätzliche Angaben",
  "accountDeletion.review.deletionDate": "Löschdatum (Ortszeit)",
  "accountDeletion.review.deletionDateHint":
    "Berechnet aus dem jetzigen Zeitpunkt plus der 14-tägigen Wartefrist. Der Server bestätigt die genaue Zeit beim Absenden.",
  "accountDeletion.review.consequencesTitle": "Was als Nächstes passiert",
  "accountDeletion.review.consequence1":
    "Dein Konto wird sofort deaktiviert, nachdem der Antrag angenommen wurde.",
  "accountDeletion.review.consequence2":
    "Du hast 14 Tage Zeit, die Löschung auf dieser Seite oder über das Dashboard-Banner zu widerrufen.",
  "accountDeletion.review.consequence3":
    "Nach 14 Tagen werden deine personenbezogenen Daten anonymisiert. Finanzunterlagen bleiben für gesetzliche Aufbewahrungspflichten pseudonymisiert.",
  "accountDeletion.review.consequence4":
    "Wenn vor der Löschung ein neuer Blocker auftritt, pausiert die Löschung und du wirst gebeten, ihn zu lösen und erneut zu beantragen.",
  "accountDeletion.review.noNote": "Keine zusätzlichen Angaben",
  "accountDeletion.banner.scheduledTitle":
    "Dein Konto ist zur Löschung vorgemerkt",
  "accountDeletion.banner.blockedTitle": "Kontolöschung ist blockiert",
  "accountDeletion.banner.scheduledBody":
    "Löschdatum: {date}. Dein Konto ist bis dahin deaktiviert; widerrufe jederzeit, um es wiederherzustellen.",
  "accountDeletion.banner.blockedBody":
    "Die Löschung ist pausiert, bis du den Blocker löst. Gespeichertes geplantes Datum: {date}.",
  "accountDeletion.banner.viewDetails": "Details ansehen",
  "accountDeletion.banner.dismiss": "Schließen",
  "accountDeletion.errors.cancel":
    "Der Löschantrag konnte nicht widerrufen werden. Versuche es erneut.",
  "accountDeletion.errors.submit":
    "Der Löschantrag konnte nicht gesendet werden. Versuche es erneut.",
  "accountDeletion.errors.blocked":
    "Löse die Blocker unten, bevor du die Löschung beantragst.",
  "accountDeletion.errors.precheck":
    "Die Voraussetzungen für die Löschung konnten nicht geprüft werden. Versuche es erneut.",
};

export default messages;
