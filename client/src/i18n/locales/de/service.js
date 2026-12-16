const messages = {
  /* ---------- Leistungskatalog ---------- */
  "service.catalogue.untitled": "Leistung ohne Titel",
  "service.catalogue.noDescription": "Noch keine Beschreibung verfügbar.",
  "service.catalogue.from": "Ab",
  "service.catalogue.upTo": "bis zu {price}",
  "service.catalogue.priceOnRequest": "Preis auf Anfrage",
  "service.catalogue.viewAria": "{title} ansehen",
  "service.catalogue.viewProviderAria": "{title} von {provider} ansehen",
  "service.catalogue.saveAria":
    "{title} zu Gespeicherten Leistungen hinzufügen",
  "service.catalogue.removeAria":
    "{title} aus Gespeicherten Leistungen entfernen",
  "service.catalogue.save": "Zu Gespeicherten hinzufügen",
  "service.catalogue.remove": "Aus Gespeicherten entfernen",
  "service.catalogue.verified": "Verifiziert",
  "service.catalogue.favoriteError":
    "Deine gespeicherten Leistungen konnten nicht aktualisiert werden. Bitte versuche es erneut.",
  "service.catalogue.ratingAria":
    "Bewertet mit {rating} von 5 aus {count} Bewertungen",
  "service.catalogue.imageAlt": "{title} von {provider}",

  /* ---------- Gemeinsame Begriffe im Katalog ---------- */
  "service.common.new": "Neu",
  "service.common.free": "Kostenlos",
  "service.common.general": "Allgemein",
  "service.common.session": "Sitzung",
  "service.common.category": "Kategorie",
  "service.common.openingChat": "Chat wird geöffnet…",

  /* ---------- Lokalisierte Katalogkategorien ---------- */
  "service.category.career-coaching": "Karrierecoaching",
  "service.category.certificate-recognition": "Berufsanerkennung",
  "service.category.german-language": "Deutsche Sprache",
  "service.category.translation-services": "Übersetzungsdienste",
  "service.category.visa-immigration": "Visum & Einwanderung",
  "service.category.recruitment-services": "Personalvermittlung",
  "service.category.relocation-services": "Umzugsservices",
  "service.category.university-student-services": "Service für Studierende",
  "service.category.relocation": "Umzug",
  "service.category.visa": "Visum",

  /* ---------- Lokalisierte Katalog-Unterkategorien ---------- */
  "service.subcategory.job-search-strategy-germany":
    "Jobsuche-Strategie (Deutschland)",
  "service.subcategory.relocation-support": "Umzugsunterstützung",
  "service.subcategory.bureaucracy-support": "Behördenunterstützung",
  "service.subcategory.housing-search": "Wohnungssuche in Deutschland",
  "service.subcategory.anmeldung-support": "Anmeldung-Unterstützung",
  "service.subcategory.health-insurance-registration":
    "Krankenversicherung anmelden",
  "service.subcategory.bank-account-setup": "Bankkonto eröffnen",
  "service.subcategory.utilities-setup": "SIM-Karte & Verträge einrichten",
  "service.subcategory.visa-file-preparation": "Visumsunterlagen vorbereiten",
  "service.subcategory.job-seeker-visa": "Jobsuche-Visum",
  "service.subcategory.student-visa-support":
    "Unterstützung beim Studentenvisum",
  "service.subcategory.business-german": "Business-Deutsch",
  "service.subcategory.career-coaching-general": "Karrierecoaching",
  "service.subcategory.cv-cover-letter": "Lebenslauf & Anschreiben",
  "service.subcategory.job-interview-preparation": "Interviewvorbereitung",
  "service.subcategory.private-lessons": "Privatunterricht",
  "service.subcategory.daad-support": "DAAD-Bewerbungshilfe",

  /* ---------- Filter, Suche und Sortierung ---------- */
  "service.filters.aria": "{label}-Filter",
  "service.filters.ariaWithValue": "{label}-Filter: {value}",
  "service.filters.reset": "{label} zurücksetzen",
  "service.filters.category": "Kategorie",
  "service.filters.rating": "Bewertung",
  "service.filters.price": "Preis",
  "service.filters.priceAria": "Preis-Filter",
  "service.filters.priceAriaActive": "Preis-Filter (aktiv)",
  "service.filters.rangeTitle": "{label}bereich festlegen (EUR)",
  "service.filters.minAria": "Mindestpreis in Euro",
  "service.filters.maxAria": "Höchstpreis in Euro",
  "service.filters.minPlaceholder": "Min. €",
  "service.filters.maxPlaceholder": "Max. €",
  "service.filters.done": "Fertig",
  "service.filters.open": "Filter",
  "service.filters.openWithCount": "Filter, {count} aktiv",
  "service.filters.sheetTitle": "Leistungen filtern",
  "service.filters.close": "Filter schließen",
  "service.filters.allCategories": "Alle Kategorien",
  "service.filters.anyRating": "Alle Bewertungen",
  "service.filters.showResults": "Ergebnisse anzeigen",
  "service.filters.rating4": "4 Sterne & mehr",
  "service.filters.rating45": "4,5 Sterne & mehr",
  "service.filters.rating3": "3 Sterne & mehr",
  "service.filters.sortAria": "Leistungen sortieren",
  "service.filters.sortAriaWithValue": "Leistungen sortieren: {value}",
  "service.filters.sort": "Sortieren",
  "service.sort.recommended": "Empfohlen",
  "service.sort.newest": "Neueste",
  "service.sort.topRated": "Bestbewertet",
  "service.sort.mostViewed": "Meistgesehen",
  "service.sort.titleAZ": "Titel A–Z",
  "service.hud.regionAria": "Leistungen suchen und filtern",
  "service.hud.searchLabel": "Leistungen suchen",
  "service.hud.searchPlaceholder": "Umzugsleistungen suchen…",
  "service.hud.searchAria": "Leistungen nach Titel und Beschreibung suchen",
  "service.pagination.aria": "Seitennavigation der Leistungen",
  "service.pagination.previous": "Zurück",
  "service.pagination.next": "Weiter",
  "service.pagination.previousAria": "Vorherige Seite",
  "service.pagination.nextAria": "Nächste Seite",
  "service.pagination.page": "Seite {current} von {total}",

  /* ---------- Öffentliches Leistungsprofil ---------- */
  "service.profile.loadError":
    "Diese Leistung konnte nicht geladen werden. Bitte versuche es erneut.",
  "service.profile.loading": "Leistung wird geladen…",
  "service.profile.unavailable": "Leistung nicht verfügbar",
  "service.profile.notFound": "Leistung nicht gefunden",
  "service.profile.notFoundBody": "Diese Leistung ist nicht mehr verfügbar.",
  "service.profile.accountLoading":
    "Dein Konto wird noch geladen. Bitte versuche es gleich noch einmal.",
  "service.profile.favoriteError":
    "Deine Gespeicherten Leistungen konnten nicht aktualisiert werden. Bitte versuche es erneut.",
  "service.profile.checkoutOptionError":
    "Die Zahlung für diese Option konnte nicht gestartet werden. Bitte versuche es erneut.",
  "service.profile.checkoutError":
    "Die Zahlung konnte nicht gestartet werden. Prüfe deine Verbindung und versuche es erneut.",
  "service.profile.providerContactUnavailable":
    "Die Kontaktdaten des Dienstleisters sind gerade nicht verfügbar.",
  "service.profile.chatError":
    "Die Anfrage zu dieser Leistung konnte nicht geöffnet werden. Bitte versuche es erneut.",
  "service.profile.breadcrumbAria": "Brotkrümelnavigation",
  "service.profile.shareAria": "Diese Leistung teilen",
  "service.profile.share": "Teilen",
  "service.profile.eyebrow": "Leistung",
  "service.profile.addFavorite": "Zu Favoriten hinzufügen",
  "service.profile.removeFavorite": "Aus Favoriten entfernen",
  "service.profile.favorite": "Favorit",
  "service.profile.saved": "Gespeichert",
  "service.profile.viewProviderAria": "Profil von {provider} ansehen",
  "service.profile.by": "Von",
  "service.profile.providedBy": "Angeboten von",
  "service.profile.badgeHint":
    "Fahre über ein Badge oder tippe es an, um die Bedeutung zu sehen.",
  "service.profile.defaultProvider": "Germany Assist Dienstleister",
  "service.profile.messageProvider": "Zu dieser Leistung fragen",
  "service.profile.messageProviderOrder": "Nachricht zu deiner Bestellung",
  "service.profile.experience": "Das Erlebnis",
  "service.profile.ownerBanner": "Du siehst dein öffentliches Angebot",
  "service.profile.ownerWorkspace": "Zurück zur Verwaltung",
  "service.profile.ownerEdit": "Angebot bearbeiten",
  "service.profile.adminPreview": "Admin-Vorschau",
  "service.profile.adminOpen": "Admin-Ansicht öffnen",
  "service.profile.clientOnlyNote":
    "Du bist mit einem Anbieter- oder Admin-Konto angemeldet. Buchung, Favoriten und Anfragen sind mit einem Kundenkonto möglich.",
  "service.profile.accountError":
    "Wir konnten deine Kontodaten nicht laden. Versuche es erneut, um deine Buchungsoptionen zu sehen.",
  "service.profile.actionNotAllowed":
    "Diese Aktion ist für dein Konto nicht verfügbar.",
  "service.profile.bookingStepsTitle": "So läuft die Buchung",
  "service.profile.bookingStepProtect":
    "Deine Zahlung ist geschützt, bis du die Lieferung bestätigst. Wird kein Streitfall eröffnet, wird sie nach der 14-tägigen Prüfungsfrist freigegeben.",
  "service.profile.bookingStepAccept":
    "Der Anbieter hat 3 Tage Zeit, den Auftrag anzunehmen oder abzulehnen. Lehnt er ab oder antwortet er nicht, wird der Auftrag storniert und dir der Betrag automatisch erstattet.",
  "service.profile.bookingStepConfirm":
    "Bestätige die Lieferung, sobald die Arbeit erledigt ist, oder eröffne einen Streitfall, wenn etwas nicht stimmt.",
  "service.profile.termsLink": "AGB lesen",
  "service.profile.requirementsTitle": "Was du vorbereiten musst",
  "service.profile.formatLabel": "Format",
  "service.profile.specialisationLabel": "Spezialisierung",
  "service.profile.providerView": "Anbieterprofil ansehen",
  "service.profile.reviewsTitle": "Bewertungen",
  "service.profile.loadErrorBody":
    "Wir konnten dieses Angebot gerade nicht laden. Prüfe deine Verbindung und versuche es erneut.",
  "service.profile.browseServices": "Leistungen ansehen",

  /* ---------- Buchungsleiste ---------- */
  "service.booking.perSchedule": "Pro Zeitplan",
  "service.booking.selectedVariant": "Gewählte Variante",
  "service.booking.ratingAria": "Bewertung: {rating} von 5",
  "service.booking.ratingNone": "Bewertung: noch keine Bewertungen",
  "service.booking.chooseSchedule": "Zeitplan wählen",
  "service.booking.choosePackage": "Paket wählen",
  "service.booking.schedulesAria": "Verfügbare Zeitpläne",
  "service.booking.packagesAria": "Verfügbare Pakete",
  "service.booking.optionFallback": "Option",
  "service.booking.optionAria": "{label}, {price}",
  "service.booking.optionAriaPurchased": "{label}, {price}, bereits gekauft",
  "service.booking.purchased": "Gekauft",
  "service.booking.noOptions":
    "Für diese Leistung gibt es noch keine Buchungsoptionen.",
  "service.booking.viewTimeline": "Zeitplan ansehen",
  "service.booking.viewOrders": "Meine Bestellungen ansehen",
  "service.booking.preparing": "Zahlung wird vorbereitet…",
  "service.booking.bookNow": "Jetzt buchen",
  "service.booking.signIn": "Melde dich an, um diese Leistung zu buchen.",
  "service.booking.signInKeep":
    "Melde dich an, um zu buchen. Deine Auswahl bleibt erhalten.",
  "service.booking.contactProvider": "Dienstleister kontaktieren",
  "service.booking.viewProviderProfile": "Dienstleisterprofil ansehen",
  "service.booking.ownOption": "Du besitzt diese Option bereits",
  "service.booking.ownedThis": "Du besitzt diese Option",
  "service.booking.ownAnother": "Du besitzt eine andere Option dieser Leistung",
  "service.booking.providedBy": "Angeboten von",
  "service.booking.viewOrder": "Bestellung ansehen",
  "service.booking.openTimeline": "Zeitplan öffnen",
  "service.booking.selectedOptionAria": "Gewählte Option: {label}, {price}",
  "service.booking.changeOption": "Ändern",
  "service.booking.optionSheetTitle": "Option wählen",
  "service.booking.optionSheetClose": "Optionen schließen",
  "service.booking.optionsDialogAria": "Buchungsoption wählen",
  "service.booking.panelAria": "Buchung",
  "service.booking.checkingAccess": "Zugriff wird geprüft…",
  "service.booking.accessCheckError":
    "Wir konnten deine bestehenden Bestellungen nicht prüfen. Versuche es erneut, um zu sehen, ob du diese Option bereits besitzt.",
  "service.booking.deliveryLabel": "Lieferzeit",
  "service.booking.orderStatus.pending_acceptance": "Wartet auf Annahme",
  "service.booking.orderStatus.active": "In Bearbeitung",
  "service.booking.orderStatus.pending_completion":
    "Wartet auf deine Bestätigung",
  "service.booking.orderStatus.completed": "Abgeschlossen",
  "service.booking.orderStatus.cancelled": "Storniert",
  "service.booking.orderStatus.refunded": "Erstattet",
  "service.booking.orderStatus.dispute_open": "Streitfall in Prüfung",
  "service.booking.orderStatus.dispute_in_review": "Streitfall in Prüfung",
  "service.booking.orderNextStep.pending_acceptance":
    "Der Anbieter hat 3 Tage Zeit, den Auftrag anzunehmen oder abzulehnen.",
  "service.booking.orderNextStep.active": "Fällig am {date}",
  "service.booking.orderNextStep.activeNoDue":
    "Deine Bestellung ist in Bearbeitung.",
  "service.booking.orderNextStep.pending_completion":
    "Bestätige die Lieferung oder eröffne einen Streitfall in deiner Bestellung.",
  "service.booking.orderNextStep.completed":
    "Bestellung und Rechnung im Dashboard ansehen.",
  "service.booking.orderNextStep.cancelled":
    "Details in deiner Bestellung ansehen.",
  "service.booking.orderNextStep.refunded":
    "Details in deiner Bestellung ansehen.",
  "service.booking.orderNextStep.dispute_open":
    "Sieh dir die Bestellung an, um den Streitfall zu verfolgen.",
  "service.booking.orderNextStep.dispute_in_review":
    "Sieh dir die Bestellung an, um den Streitfall zu verfolgen.",
  "service.booking.orderNextStep.dispute_resolved":
    "Sieh dir die Bestellung an, um das Ergebnis des Streitfalls zu sehen.",

  /* ---------- Bewertungen ---------- */
  "service.review.countOne": "1 Bewertung",
  "service.review.countMany": "{count} Bewertungen",
  "service.review.ratingAria": "Durchschnittsbewertung: {rating} von 5",
  "service.review.ratingNone": "Durchschnittsbewertung: noch keine Bewertungen",
  "service.review.updating": "Bewertungen werden aktualisiert…",
  "service.review.updated": "Deine Bewertung wurde aktualisiert.",
  "service.review.published": "Danke! Deine Bewertung wurde veröffentlicht.",
  "service.review.saveError":
    "Deine Bewertung konnte nicht gespeichert werden. Bitte versuche es erneut.",
  "service.review.validationEmpty":
    "Schreib bitte ein paar Worte zu deiner Erfahrung.",
  "service.review.validationLong":
    "Deine Bewertung ist zu lang. Bitte bleib unter {max} Zeichen.",
  "service.review.dismissAria": "Bestätigung der Bewertung schließen",
  "service.review.updateFeedback": "Aktualisiere dein Feedback",
  "service.review.shareThoughts": "Teile deine Erfahrung",
  "service.review.alreadyReviewed":
    "Du hast diese Leistung bereits bewertet. Möchtest du etwas ändern?",
  "service.review.helpCommunity": "Hilf der Community mit deiner Erfahrung.",
  "service.review.edit": "Bewertung bearbeiten",
  "service.review.leave": "Bewertung schreiben",
  "service.review.none":
    "Noch keine Bewertungen. Sei die erste Person, die ihre Erfahrung teilt.",
  "service.review.showAll": "Alle Bewertungen anzeigen",
  "service.review.dialogDescription":
    "Bewerte diese Leistung mit einem bis fünf Sternen und schreibe eine kurze Bewertung.",
  "service.review.ratingLabel": "Bewertung",
  "service.review.rateAria": "{star} von 5 Sternen vergeben",
  "service.review.experienceLabel": "Deine Erfahrung",
  "service.review.placeholder": "Wie fandest du die Leistung?",
  "service.review.requiredHint": "Pflichtfeld. Sag, was dir aufgefallen ist.",
  "service.review.saving": "Wird gespeichert…",
  "service.review.update": "Bewertung aktualisieren",
  "service.review.submit": "Bewertung abschicken",
  "service.review.closeAria": "Bewertungsdialog schließen",
  "service.review.verifiedCustomer": "Verifizierter Kunde",
  "service.review.noComment": "Kein schriftlicher Kommentar.",
  "service.review.ratedAria": "Mit {rating} von 5 bewertet",
  "service.review.panelAria": "Alle Bewertungen",
  "service.review.panelTitle": "Alle Bewertungen",
  "service.review.loading": "Bewertungen werden geladen…",
  "service.review.panelCountOne": "1 verifizierte Erfahrung",
  "service.review.panelCountMany": "{count} verifizierte Erfahrungen",
  "service.review.panelCloseAria": "Bewertungsbereich schließen",
  "service.review.panelEmpty": "Noch keine Bewertungen.",
  "service.review.loadError":
    "Die Bewertungen konnten nicht geladen werden. Bitte versuche es erneut.",
  "service.review.listUnavailable":
    "Bewertungen konnten gerade nicht angezeigt werden. Versuche es erneut.",
  "service.review.reviewsAria": "Bewertungen",

  /* ---------- Leistungsseite (Dienstleister-/Admin-Ansicht) ---------- */
  "service.sp.loading": "Details werden geladen…",
  "service.sp.notFound": "Leistung nicht gefunden.",
  "service.sp.verified": "Identität verifiziert",
  "service.sp.reviewsCount": "({count} Bewertungen)",
  "service.sp.views": "{count} Aufrufe in letzter Zeit",
  "service.sp.by": "Leistung von",
  "service.sp.authorizedProvider": "Autorisierter Dienstleister",
  "service.sp.typeLine": "{type} · {category}",
  "service.sp.typeOneTime": "Einmalige Leistung",
  "service.sp.typeTimeline": "Laufende Leistung",
  "service.sp.secureTitle": "Sicherer Ablauf",
  "service.sp.secureBody": "Verschlüsselte Verarbeitung deiner Dokumente.",
  "service.sp.onlineTitle": "100 % online",
  "service.sp.onlineBody": "Digital verwaltet für weltweiten Zugriff.",
  "service.sp.about": "Über diese Leistung",
  "service.sp.noDescription": "Keine Beschreibung angegeben.",
  "service.sp.priceConfigs": "Preisgestaltung",
  "service.sp.fixedVariants": "Feste Varianten",
  "service.sp.timelineBased": "Zeitplanbasiert",
  "service.sp.noOptions": "Noch keine Buchungsoptionen eingerichtet.",

  /* ---------- Admin-/Dienstleister-Lesansicht des Profils ---------- */
  "service.adminProfile.internalError": "Interner Serverfehler.",
  "service.adminProfile.console": "Admin-Konsole",
  "service.adminProfile.serviceFallback": "Leistung",
  "service.adminProfile.reviewing": "In Prüfung: {category}",
  "service.adminProfile.auditMode": "Audit-Modus",
  "service.adminProfile.description": "Beschreibungsdetails",
  "service.adminProfile.metrics": "Leistungskennzahlen",
  "service.adminProfile.views": "Plattform-Aufrufe",
  "service.adminProfile.avgRating": "Ø-Bewertung",
  "service.adminProfile.totalReviews": "Bewertungen gesamt",
  "service.adminProfile.archived": "Archiviert",
  "service.adminProfile.publicProfile": "Öffentliches Leistungsprofil",
  "service.adminProfile.reviewTitle": "Prüfentscheidung",
  "service.adminProfile.pendingHint":
    "Diese Leistung wartet auf eine Entscheidung. Mit der Freigabe wird sie für Kunden sichtbar.",

  /* ---------- Assistent zum Erstellen einer Leistung ---------- */
  "service.create.updateRequired": "Aktualisierung erforderlich",
  "service.create.rejectionReason": "Ablehnungsgrund: {reason}",
  "service.create.modifying": "Bestehende Leistung bearbeiten",
  "service.create.creating": "Neue Leistung erstellen",
  "service.create.progress": "Fortschritt: Schritt {current} / 3",
  "service.create.livePreview": "Live-Vorschau",
  "service.create.previewBadge": "Vorschau",
  "service.create.progressLabel": "Fortschritt der Leistungserstellung",
  "service.create.stepBasics.eyebrow": "Grundlagen",
  "service.create.pricing.eyebrow": "Preise",
  "service.create.pricing.commissionTitle": "Germany-Assist-Provision: {percent} %",
  "service.create.pricing.commissionHint":
    "Germany Assist behält {percent} % jeder Bestellung. Die restlichen {netPercent} % werden an dich ausgezahlt.",
  "service.create.pricing.netReceipt":
    "Du erhältst {net} nach der Plattformgebühr von {percent} %.",
  "service.create.review.commissionRow": "Plattformprovision",
  "service.create.review.commissionValue": "{percent} % — du erhältst {netPercent} %",
  "service.create.review.commissionValueWithNet":
    "{percent} % — du erhältst {net} bei einem Verkauf von {gross}",
  "service.create.media.eyebrow": "Medien",
  "service.create.review.eyebrow": "Veröffentlichen",
  "service.create.success.eyebrow": "Abgeschlossen",
  "service.create.steps.basics": "Basis",
  "service.create.steps.pricing": "Preise",
  "service.create.steps.media": "Medien",
  "service.create.steps.status": "Status",
  "service.create.steps.type": "Anzeigentyp",
  "service.create.steps.details": "Details",
  "service.create.steps.review": "Prüfen",
  "service.create.selectOption": "Option wählen",
  "service.create.noOptions": "Keine Optionen verfügbar",
  "service.create.stepBasics.title": "Basisinformationen",
  "service.create.stepBasics.subtitle":
    "Lege die Kernidentität und die Anforderungen deiner Leistung fest.",
  "service.create.stepBasics.serviceTitle": "Titel der Leistung",
  "service.create.stepBasics.titlePlaceholder":
    "z. B. Professionelle Visaberatung",
  "service.create.stepBasics.subcategory": "Unterkategorie",
  "service.create.stepBasics.categoryVerificationHint":
    "Nur Kategorien, die im Verifizierungszentrum freigegeben wurden, stehen zur Verfügung. Verifiziere eine weitere Kategorie, um Leistungen dafür anzubieten.",
  "service.create.stepBasics.categoryVerificationLoading":
    "Deine verifizierten Kategorien werden geprüft…",
  "service.create.stepBasics.categoryVerificationError":
    "Deine verifizierten Kategorien konnten nicht geladen werden. Aktualisiere die Seite und versuche es erneut.",
  "service.create.stepBasics.categoryVerificationEmpty":
    "Du hast noch keine freigegebene Kategorie. Reiche im Verifizierungszentrum eine Kategorieverifizierung ein, bevor du eine Leistung erstellst.",
  "service.create.stepBasics.categoryVerificationAction":
    "Verifizierungszentrum öffnen",
  "service.create.stepBasics.description": "Beschreibung der Leistung",
  "service.create.stepBasics.descriptionPlaceholder":
    "Beschreibe dein Angebot ausführlich…",
  "service.create.stepBasics.requirements": "Anforderungen an den Kunden",
  "service.create.stepBasics.requirementsHint":
    "Was muss die Person bereitstellen, um deine Leistung zu erhalten?",
  "service.create.stepBasics.requirementPlaceholder":
    "z. B. Gescannte Passkopie",
  "service.create.stepBasics.addRequirement": "Anforderung hinzufügen",
  "service.create.stepBasics.removeRequirement": "Anforderung entfernen",
  "service.create.stepBasics.next": "Weiter: Preise",
  "service.create.pricing.title": "Preise & Struktur",
  "service.create.pricing.subtitle":
    "Lege fest, wie du diese Leistung anbietest, und deine Kapazität.",
  "service.create.pricing.oneTime": "Einmalig",
  "service.create.pricing.oneTimeHint": "Feste Stufen & Lieferung",
  "service.create.pricing.timeline": "Zeitplan",
  "service.create.pricing.timelineHint": "Termine & Kapazität",
  "service.create.pricing.variants": "Varianten der Leistung",
  "service.create.pricing.variantName": "Name der Variante (z. B. Basispaket)",
  "service.create.pricing.deliveryTime":
    "Lieferzeit in Tagen (z. B. 3) — null lassen, wenn die Lieferzeit unbekannt ist",
  "service.create.pricing.price": "Preis",
  "service.create.pricing.removeItem": "Eintrag entfernen",
  "service.create.pricing.timelines": "Zeitpläne der Leistung",
  "service.create.pricing.batchLabel":
    "Bezeichnung des Durchgangs (z. B. Winteraufnahme)",
  "service.create.pricing.maxPeople": "Max. Pers.",
  "service.create.pricing.start": "Start",
  "service.create.pricing.end": "Ende",
  "service.create.pricing.deadline": "Frist",
  "service.create.pricing.addVariant": "Variante hinzufügen",
  "service.create.pricing.addTimeline": "Zeitplan hinzufügen",
  "service.create.pricing.courseTotal":
    "{sessions} in allen Durchgängen · {hours} Std. gesamt",
  "service.create.pricing.datesFromCalendar":
    "Start und Ende richten sich automatisch nach dem frühesten und spätesten Unterrichtstag.",
  "service.create.pricing.next": "Weiter: Medien",
  "service.create.media.title": "Bilder überzeugen",
  "service.create.media.subtitle":
    "Lade ein Titelbild und dein Portfolio hoch.",
  "service.create.media.mainPhoto": "Hauptfoto",
  "service.create.media.profileAlt": "Profilbild",
  "service.create.media.galleryAlt": "Galeriebild",
  "service.create.media.uploadCover": "Titelbild hochladen",
  "service.create.media.removeImage": "Bild entfernen",
  "service.create.media.galleryOptional": "Galerie (optional)",
  "service.create.media.next": "Weiter: Status und Prüfung",
  "service.create.review.title": "Bereit?",
  "service.create.review.subtitle":
    "Wähle, wie du mit deinem Leistungsangebot weitermachen möchtest.",
  "service.create.review.saveDraft": "Als Entwurf speichern",
  "service.create.review.saveDraftHint":
    "Behalte deinen Fortschritt privat. Du kannst die Leistung fertigstellen und veröffentlichen, wann du bereit bist.",
  "service.create.review.requestReview": "Prüfung anfragen",
  "service.create.review.requestReviewHint":
    "Reiche deine Leistung bei unserem Team ein. Nach der Freigabe wird sie für Kunden buchbar.",
  "service.create.review.timingHint":
    "Die Prüfung dauert in der Regel 24–48 Stunden. Du erhältst eine E-Mail, sobald die Leistung online ist.",
  "service.create.review.updateStatus": "Status aktualisieren",
  "service.create.review.confirm": "Bestätigen & abschließen",
  "service.create.success.changesSaved": "Änderungen gespeichert",
  "service.create.success.changesSavedHint":
    "Deine Leistung wurde erfolgreich aktualisiert.",
  "service.create.success.draft": "Als Entwurf gespeichert",
  "service.create.success.draftHint":
    "Dein Fortschritt ist gesichert. Du findest die Leistung in deinen Entwürfen, wenn du sie fertigstellen möchtest.",
  "service.create.success.review": "In Prüfung",
  "service.create.success.reviewHint":
    "Wir haben deine Anfrage erhalten! Unser Team prüft deine Leistung. Du wirst benachrichtigt, sobald sie freigegeben ist.",
  "service.create.success.allSet": "Alles bereit!",
  "service.create.success.allSetHint":
    "Deine Leistung ist jetzt online und buchbar.",
  "service.create.success.preview": "Service-Arbeitsbereich öffnen",
  "service.create.success.dashboard": "Zum Dashboard",

  /* ---------- Add listing flow ---------- */
  "service.create.type.eyebrow": "Anzeigentyp",
  "service.create.type.title": "Was möchtest du einstellen?",
  "service.create.type.subtitle":
    "Wähle die Form deines Angebots. Leistungen verkaufen Pakete mit Lieferfrist, Kurse verkaufen geplante Durchgänge mit begrenzten Plätzen.",
  "service.create.type.service": "Leistung",
  "service.create.type.serviceHint":
    "Einmalig oder wiederkehrend, jeweils für eine Person erbracht.",
  "service.create.type.course": "Kurs",
  "service.create.type.courseHint":
    "Mehrteiliges Programm mit genauen Unterrichtstagen, Sitzungszeiten, Anmeldefrist und begrenzter Teilnehmerzahl.",
  "service.create.type.locked":
    "Der Anzeigentyp kann nicht mehr geändert werden, sobald eine Bestellung vorliegt.",
  "service.create.type.next": "Weiter",

  "service.create.delivery.online": "Online",
  "service.create.delivery.inPerson": "Vor Ort",
  "service.create.delivery.hybrid": "Hybrid",

  "service.create.details.eyebrow": "Details",
  "service.create.details.serviceTitle": "Informationen zur Leistung",
  "service.create.details.courseTitle": "Informationen zum Kurs",
  "service.create.details.subtitle":
    "Alles, was Kunden wissen müssen, bevor sie buchen.",
  "service.create.details.fixErrors":
    "Bitte korrigiere die markierten Felder, bevor du fortfährst.",
  "service.create.details.coverSection": "Titelbild",
  "service.create.details.cover": "Vorschaubild",
  "service.create.details.coverAlt": "Titelbild der Anzeige",
  "service.create.details.coverBadge": "Titel",
  "service.create.details.coverHint": "JPG oder PNG · 4:3 empfohlen",
  "service.create.details.coverRequired": "Ein Titelbild ist erforderlich.",
  "service.create.details.uploadCover": "Titelbild hochladen",
  "service.create.details.gallery": "Galerie (optional)",
  "service.create.details.galleryHint":
    "Mit „Zuerst anzeigen“ legst du fest, welches Bild oder Video Kunden zuerst sehen.",
  "service.create.details.galleryAlt": "Galeriebild",
  "service.create.details.images": "Bilder",
  "service.create.details.videos": "Video",
  "service.create.details.addMedia": "Bilder oder Video hinzufügen",
  "service.create.details.removeImage": "Bild entfernen",
  "service.create.details.showFirst": "Zuerst anzeigen",
  "service.create.details.identitySection": "Titel, Kategorie und Lieferung",
  "service.create.details.titleLabel": "Titel",
  "service.create.details.titlePlaceholder":
    "z. B. Deutschkurs A1 für Anfänger",
  "service.create.details.titleRequired": "Titel ist erforderlich.",
  "service.create.details.titleTooLong":
    "Der Titel darf höchstens {max} Zeichen lang sein.",
  "service.create.details.categoryRequired": "Bitte wähle eine Kategorie.",
  "service.create.details.subcategoryRequired":
    "Bitte wähle eine Unterkategorie.",
  "service.create.details.deliveryMode": "Lieferart",
  "service.create.details.deliveryRequired":
    "Bitte wähle, wie du dieses Angebot erbringst.",
  "service.create.details.packagesSection": "Pakete und Preise",
  "service.create.details.packagesHint":
    "Füge mindestens ein Paket hinzu. Der Preis ist das, was Kunden zahlen; die Frist gibt an, wie viele Tage du nach der Buchung brauchst.",
  "service.create.details.cohortsSection": "Durchgang und Zeitplan",
  "service.create.details.cohortsHint":
    "Füge den ersten Durchgang hinzu und wähle seine Unterrichtstage im Kalender. Weitere Durchgänge kannst du nach der Freigabe ergänzen.",
  "service.create.details.variantName": "Name der Variante",
  "service.create.details.variantNameRequired":
    "Der Paketname ist erforderlich.",
  "service.create.details.variantNameLength":
    "Der Paketname muss 3–100 Zeichen lang sein.",
  "service.create.details.variantNameUnique":
    "Paketnamen müssen innerhalb der Leistung eindeutig sein.",
  "service.create.details.cohortName": "Name des Zeitplans",
  "service.create.details.price": "Preis (€)",
  "service.create.details.deadline": "Lieferfrist (Tage)",
  "service.create.details.deadlinePlaceholder": "z. B. 3",
  "service.create.details.maxParticipants": "Max. Teilnehmer",
  "service.create.details.registrationDeadline": "Anmeldefrist",
  "service.create.details.registrationDeadlineHint":
    "Wird automatisch auf einen Tag vor dem Startdatum gesetzt. Du kannst sie ändern, sie muss aber vor Kursbeginn liegen.",
  "service.create.details.packageRequired":
    "Füge mindestens ein Paket hinzu.",
  "service.create.details.packageInvalid":
    "Jedes Paket braucht einen Namen, einen Preis über null und eine Lieferfrist.",
  "service.create.details.cohortRequired":
    "Füge mindestens einen Durchgang hinzu.",
  "service.create.details.cohortInvalid":
    "Jeder Durchgang braucht einen Namen, einen Preis, eine Teilnehmergrenze, gültige Termine (Anmeldefrist vor Start, Ende nach Start) und vollständige Sitzungszeiten.",
  "service.create.details.descriptionSection":
    "Beschreibung und Anforderungen",
  "service.create.details.descriptionTooShort":
    "Die Beschreibung muss mindestens {min} Zeichen lang sein.",
  "service.create.details.descriptionTooLong":
    "Die Beschreibung darf höchstens {max} Zeichen lang sein.",
  "service.create.details.minChars": "min. {min}",
  "service.create.details.requirementsLabel":
    "Benötigte Dateien / Dokumente der Kunden",
  "service.create.details.optional": "optional",
  "service.create.details.next": "Weiter zur Prüfung",

  "service.create.review.summaryTitle": "Prüfe dein Angebot",
  "service.create.review.summarySubtitle":
    "Kontrolliere die Angaben unten. Du kannst jederzeit zurückgehen und etwas ändern.",
  "service.create.review.typeRow": "Typ",
  "service.create.review.titleRow": "Titel",
  "service.create.review.categoryRow": "Kategorie",
  "service.create.review.priceRow": "Preis",
  "service.create.review.perService": "/ Leistung",
  "service.create.review.perCourse": "/ Kurs",
  "service.create.review.modeRow": "Lieferart",
  "service.create.review.deadlineRow": "Lieferfrist",
  "service.create.review.deadlineValue": "{days} Tage nach Buchung",
  "service.create.review.scheduleRow": "Erster Durchgang",
  "service.create.review.seats": "{count} Plätze",
  "service.create.review.thumbnailRow": "Vorschaubild",
  "service.create.review.none": "Nicht festgelegt",
  "service.create.review.saveChanges": "Änderungen speichern",
  "service.create.review.submitting": "Wird gesendet…",
  "service.create.review.publish": "Veröffentlichung anfragen",

  /* ---------- Zeitplan ---------- */
  "service.timeline.attachment": "Anhang",
  "service.timeline.important": "Wichtig",
  "service.timeline.update": "Update {number}",
  "service.timeline.commentOne": "{count} Kommentar",
  "service.timeline.commentMany": "{count} Kommentare",
  "service.timeline.discussion": "Diskussion",
  "service.timeline.empty": "Noch keine Nachrichten",
  "service.timeline.placeholder": "Nachricht schreiben…",
  "service.timeline.you": "Du",
  "service.timeline.send": "Nachricht senden",
  "service.timeline.providerBadge": "Anbieter",
  "service.timeline.loading": "Timeline wird geladen…",
  "service.timeline.loadingComments": "Kommentare werden geladen…",
  "service.timeline.noComments":
    "Noch keine Kommentare. Starte das Gespräch.",
  "service.timeline.reply": "Antworten",
  "service.timeline.replyingTo": "Antwort an {name}",
  "service.timeline.cancelReply": "Antwort abbrechen",
  "service.timeline.replyPlaceholder": "Antwort schreiben…",
  "service.timeline.commentPlaceholder": "Kommentar schreiben…",
  "service.timeline.pinned": "Angeheftet",
  "service.timeline.emptyFeed": "Noch keine Updates",
  "service.timeline.emptyFeedHint":
    "Updates deines Anbieters erscheinen hier.",

  /* ---------- Spielerische Wege: Oberfläche ---------- */
  "service.paths.picker.profession": "Dein Beruf",
  "service.paths.picker.country": "Deine Staatsangehörigkeit",
  "service.paths.picker.goal": "Dein Ziel",
  "service.paths.picker.goalOption": "{goal} — {description}",
  "service.paths.spotlight.badge": "Neu: Spielerische Umzugspläne",
  "service.paths.spotlight.title":
    "Dein Umzug ist nicht generisch. Dein Plan sollte es auch nicht sein.",
  "service.paths.spotlight.body":
    "Wähle Beruf und Staatsangehörigkeit. Du erhältst einen Schritt-für-Schritt-Umzugsplan für deinen Deutschlandumzug mit XP, Badges, Dokumenten-Checklisten und einem Link zur offiziellen Quelle hinter jedem Schritt.",
  "service.paths.spotlight.meta":
    "{count} Schritte · {xp} XP · im Konto oder auf diesem Gerät",
  "service.paths.spotlight.cta": "Meinen Plan ansehen",
  "service.paths.spotlight.sample": "Beispielplan",
  "service.paths.spotlight.more": "+{count} weitere",
  "service.paths.page.eyebrow": "Umzugspläne",
  "service.paths.page.title":
    "Ein Umzugsplan, der zu Beruf, Pass und Ziel passt.",
  "service.paths.page.body":
    "Jeder Plan ist eine Checkliste, kein Versprechen. Jeder Schritt verlinkt eine offizielle Quelle, nennt die nötigen Dokumente und zählt deinen Fortschritt — mit XP, Stufen und Badges für echte Schritte.",
  "service.paths.page.stepCount": "{count} Schritte",
  "service.paths.page.totalXp": "{xp} XP insgesamt",
  "service.paths.page.reviewed": "Zuletzt geprüft am {date}",
  "service.paths.page.phaseCount": "{count} Schritte",
  "service.paths.page.disclaimerTitle": "Bevor du zahlst",
  "service.paths.page.notFoundTitle": "Dieser Plan ist nicht verfügbar",
  "service.paths.page.notFoundBody":
    "Prüfe Beruf, Staatsangehörigkeit und Ziel oder erstelle über die Übersicht einen neuen Plan.",
  "service.paths.page.browse": "Pläne ansehen",
  "service.paths.page.allPaths": "Alle Umzugspläne",
  "service.paths.examples.title": "Starte mit einem echten Szenario",
  "service.paths.examples.body":
    "Diese Beispiele zeigen, wie unterschiedlich ein Plan aussieht — je nach Beruf, Pass und Ziel.",
  "service.paths.examples.cta": "Diesen Plan öffnen",
  "service.paths.badges.title": "Badges, die du verdienen kannst",
  "service.paths.badges.body":
    "Badges werden aus deinen abgeschlossenen Schritten berechnet. Sie vergleichen dich nicht mit anderen und schalten nichts frei, was du nicht selbst erledigt hast.",
  "service.paths.progress.eyebrow": "Dein Fortschritt",
  "service.paths.progress.xp": "{xp} / {total} XP",
  "service.paths.progress.streak": "{count} Tage in Folge",
  "service.paths.progress.startStreak": "Starte eine Serie",
  "service.paths.progress.resetConfirm": "Fortschritt zurücksetzen",
  "service.paths.progress.keep": "Behalten",
  "service.paths.progress.reset": "Zurücksetzen",
  "service.paths.progress.aria":
    "Fortschritt des Plans: {percent} % abgeschlossen",
  "service.paths.progress.completed":
    "{completed} von {total} Schritten abgeschlossen",
  "service.paths.progress.toNext": "{xp} XP bis {level}",
  "service.paths.progress.topLevel": "Höchste Stufe erreicht",
  "service.paths.progress.badges": "Badges",
  "service.paths.progress.earned": "Erreicht",
  "service.paths.progress.notEarned": "Noch nicht erreicht",
  "service.paths.step.sourceFallback": "Offizielle Quelle",
  "service.paths.step.markComplete": "{title} als abgeschlossen markieren",
  "service.paths.step.markIncomplete":
    "{title} als nicht abgeschlossen markieren",
  "service.paths.step.documentsOne": "{count} Dokument",
  "service.paths.step.documentsMany": "{count} Dokumente",
  "service.paths.step.done": "Erledigt",
  "service.paths.step.documentsTitle": "Dokumente vorbereiten",
  "service.paths.step.findHelp": "Hilfe zu diesem Schritt finden",

  /* ---------- Spielerische Wege: Stufen und Badges ---------- */
  "service.paths.level.newcomer": "Neuling",
  "service.paths.level.explorer": "Entdecker",
  "service.paths.level.navigator": "Navigator",
  "service.paths.level.settler": "Angekommen",
  "service.paths.level.local": "Einheimisch",
  "service.paths.badge.first-move.label": "Erster Schritt",
  "service.paths.badge.first-move.description":
    "Schließe deinen ersten Schritt ab.",
  "service.paths.badge.documents-ready.label": "Dokumente bereit",
  "service.paths.badge.documents-ready.description":
    "Schließe alle Schritte ab, die Dokumente brauchen.",
  "service.paths.badge.application-in.label": "Antrag eingereicht",
  "service.paths.badge.application-in.description":
    "Schließe den Schritt zur Visumbeantragung ab.",
  "service.paths.badge.landed.label": "Gelandet",
  "service.paths.badge.landed.description":
    "Bereite die Ankunft vor und schließe deine Anmeldung ab.",
  "service.paths.badge.settled.label": "Angekommen",
  "service.paths.badge.settled.description":
    "Schließe jeden Schritt im Plan ab.",

  /* ---------- Spielerische Wege: Grundgerüst ---------- */
  "service.paths.phase.prepare": "Vor der Antragstellung",
  "service.paths.phase.apply": "Beantragen",
  "service.paths.phase.arrive": "Ankommen",
  "service.paths.phase.settle": "Einleben",
  "service.paths.disclaimer":
    "Dieser Umzugsplan ist eine Planungshilfe, keine Rechtsberatung. Die zuständige Behörde, Hochschule, der Arbeitgeber oder die deutsche Auslandsvertretung entscheidet abschließend. Prüfe vor jeder Zahlung die offizielle Quelle zu jedem Schritt.",
  "service.paths.title": "{profession} aus {country}",
  "service.paths.summary":
    "{summary} Dieser Plan ist für jemanden gedacht, der aus {country} startet mit dem Ziel: {goal}.",

  /* ---------- Spielerische Wege: Berufe ---------- */
  "service.paths.profession.software-engineer.label":
    "Softwareentwickler / IT-Spezialist",
  "service.paths.profession.software-engineer.shortLabel": "IT-Spezialist",
  "service.paths.profession.software-engineer.group": "IT & Technik",
  "service.paths.profession.software-engineer.summary":
    "Entwickle Software, Daten oder Infrastruktur für einen deutschen Arbeitgeber. Viele Teams arbeiten auf Englisch, aber kundennahe und öffentliche Stellen verlangen oft Deutsch.",
  "service.paths.profession.software-engineer.recognitionBody":
    "Ein Hochschulabschluss braucht für die Visumakte in der Regel eine ZAB-Zeugnisbewertung. IT-Spezialisten ohne formellen Abschluss können sich über vergleichbare Berufserfahrung nach den Regeln der Blauen Karte EU qualifizieren — bestätige den aktuellen Weg vor der Antragstellung bei der deutschen Auslandsvertretung.",
  "service.paths.profession.software-engineer.languageNote":
    "Viele IT-Teams arbeiten auf Englisch; Deutsch hilft bei kundennahen Rollen und im Alltag.",
  "service.paths.profession.software-engineer.document.0":
    "Abschlusszeugnis und Notenspiegel oder Nachweis vergleichbarer IT-Erfahrung",
  "service.paths.profession.software-engineer.document.1":
    "Lebenslauf auf Deutsch oder Englisch",
  "service.paths.profession.software-engineer.document.2":
    "Unterzeichnetes Stellenangebot oder Arbeitsvertrag",
  "service.paths.profession.software-engineer.document.3": "Sprachnachweis",
  "service.paths.profession.nurse.label": "Pflegefachkraft / Pflegeprofi",
  "service.paths.profession.nurse.shortLabel": "Pflege",
  "service.paths.profession.nurse.group": "Gesundheit & Pflege",
  "service.paths.profession.nurse.summary":
    "Arbeite als anerkannte Pflegefachkraft in Krankenhäusern, Pflegeheimen oder in der ambulanten Pflege. Pflege ist reglementiert, deshalb kommt die Anerkennung vor dem nützlichen Stellenangebot.",
  "service.paths.profession.nurse.recognitionTitle":
    "Lass deine Pflegequalifikation anerkennen",
  "service.paths.profession.nurse.recognitionBody":
    "Pflege ist in Deutschland reglementiert. Beantworte die Anerkennung als Pflegefachfrau/Pflegefachmann bei der zuständigen Landesbehörde. Die Behörde kann einen Anpassungslehrgang oder eine Kenntnisprüfung verlangen und legt das erforderliche Deutschniveau fest — oft B1 oder B2. Buche keinen Sprachkurs, bevor die Behörde die Anforderung bestätigt.",
  "service.paths.profession.nurse.languageNote":
    "Die Anerkennungsbehörde legt das Deutschniveau fest, oft B1 oder B2. Verlange die Entscheidung schriftlich, bevor du für einen Kurs zahlst.",
  "service.paths.profession.nurse.document.0":
    "Pflegequalifikation und Notenspiegel",
  "service.paths.profession.nurse.document.1":
    "Curriculum und Nachweis der praktischen Ausbildungsstunden",
  "service.paths.profession.nurse.document.2":
    "Deutschzertifikat auf dem geforderten Niveau",
  "service.paths.profession.nurse.document.3":
    "Anerkennungsbescheid oder Antragsbestätigung",
  "service.paths.profession.doctor.label": "Arzt / Ärztin",
  "service.paths.profession.doctor.shortLabel": "Arzt",
  "service.paths.profession.doctor.group": "Gesundheit & Pflege",
  "service.paths.profession.doctor.summary":
    "Praktiziere Medizin in Deutschland. Ärztinnen und Ärzte brauchen eine Approbation von der zuständigen Landesbehörde, nicht nur ein übersetztes Diplom.",
  "service.paths.profession.doctor.recognitionTitle":
    "Beantrage deine Approbation",
  "service.paths.profession.doctor.recognitionBody":
    "Ärztinnen und Ärzte brauchen eine Approbation von der zuständigen Landesbehörde. Rechne mit Dokumentenprüfungen, einem Deutschtest (meist fortgeschritten, oft C1) und möglicherweise einer Kenntnisprüfung. Der genaue Weg hängt von deiner Qualifikation und dem Bundesland ab; beginne mit dem Anerkennungsportal und der Landesbehörde, bevor du einen Arbeitsvertrag unterschreibst.",
  "service.paths.profession.doctor.languageNote":
    "Medizinisches Deutsch ist anspruchsvoll. Die Approbation verlangt meist fortgeschrittene Deutschkenntnisse, oft C1; die Landesbehörde bestätigt das genaue Niveau.",
  "service.paths.profession.doctor.document.0":
    "Medizinisches Diplom und Notenspiegel",
  "service.paths.profession.doctor.document.1":
    "Facharzt- oder Weiterbildungszeugnisse",
  "service.paths.profession.doctor.document.2": "Deutschzertifikat",
  "service.paths.profession.doctor.document.3":
    "Approbationsantrag und Schriftverkehr mit der Landesbehörde",
  "service.paths.profession.engineer.label":
    "Ingenieur (Maschinenbau, Bau, Elektrotechnik)",
  "service.paths.profession.engineer.shortLabel": "Ingenieur",
  "service.paths.profession.engineer.group": "IT & Technik",
  "service.paths.profession.engineer.summary":
    "Arbeite als Ingenieur in Fertigung, Bau, Energie oder Infrastruktur. Einige ingenieurtechnische Tätigkeiten sind reglementiert; meist brauchst du einen anerkannten Abschluss und einen starken technischen Lebenslauf.",
  "service.paths.profession.engineer.recognitionBody":
    "Für die meisten Ingenieurstellen unterstützt eine ZAB-Zeugnisbewertung die Visumakte. Einige Tätigkeiten — besonders mit Sicherheitsverantwortung — sind reglementiert und brauchen eine Anerkennung durch die zuständige Kammer oder Behörde. Prüfe im Anerkennungsportal deine genaue Berufsbezeichnung.",
  "service.paths.profession.engineer.languageNote":
    "Ingenieurteams arbeiten oft auf Englisch, aber auf Baustellen, in der öffentlichen Infrastruktur und in kundennahen Rollen ist Deutsch üblich.",
  "service.paths.profession.engineer.document.0":
    "Ingenieurstudium und Notenspiegel",
  "service.paths.profession.engineer.document.1":
    "ZAB-Bewertung oder Anerkennungsbescheid, falls vorhanden",
  "service.paths.profession.engineer.document.2":
    "Technischer Lebenslauf und Projektliste",
  "service.paths.profession.engineer.document.3":
    "Unterzeichnetes Stellenangebot oder Vertrag",
  "service.paths.profession.teacher.label": "Lehrer / Dozent",
  "service.paths.profession.teacher.shortLabel": "Lehrer",
  "service.paths.profession.teacher.group": "Bildung",
  "service.paths.profession.teacher.summary":
    "Unterrichte an einer Schule, Berufsschule oder einem Sprachinstitut. Schulunterricht wird von den Bundesländern geregelt, und die Anerkennungsregeln unterscheiden sich in Deutschland.",
  "service.paths.profession.teacher.recognitionTitle":
    "Lass deine Lehrqualifikation anerkennen",
  "service.paths.profession.teacher.recognitionBody":
    "Schulunterricht wird von den Bundesländern geregelt. Beantrage die Lehramtsanerkennung bei der zuständigen Schulbehörde des Landes. Rechne mit einer Dokumentenprüfung, einer Sprachanforderung und möglicherweise Zusatzausbildung oder Referendariat. Für eine Sprachschule oder Erwachsenenbildung kann der Weg anders sein — kläre die genaue Berufsbezeichnung mit dem Arbeitgeber.",
  "service.paths.profession.teacher.languageNote":
    "Für den Unterricht sind meist fortgeschrittene Deutschkenntnisse nötig, oft C1 oder C2, festgelegt von der Schulbehörde oder dem Arbeitgeber.",
  "service.paths.profession.teacher.document.0":
    "Lehramtsstudium und Notenspiegel",
  "service.paths.profession.teacher.document.1":
    "Nachweis der Unterrichtspraxis",
  "service.paths.profession.teacher.document.2": "Deutschzertifikat",
  "service.paths.profession.teacher.document.3":
    "Schriftverkehr zur Anerkennung mit der Landesbehörde",
  "service.paths.profession.accountant.label": "Buchhalter / Finanzfachkraft",
  "service.paths.profession.accountant.shortLabel": "Buchhaltung",
  "service.paths.profession.accountant.group": "Wirtschaft & Finanzen",
  "service.paths.profession.accountant.summary":
    "Arbeite in Buchhaltung, Controlling, Lohn oder Finanzanalyse. Deutsches Steuer- und Lohnrecht ist lokal, deshalb zählen Sprache und lokales Wissen mehr als eine reglementierte Lizenz.",
  "service.paths.profession.accountant.recognitionBody":
    "Die meisten Buchhaltungs- und Finanzstellen sind nicht reglementiert. Eine ZAB-Zeugnisbewertung kann trotzdem der Visumakte und Arbeitgebern helfen, deinen Abschluss einzuordnen. Deutsches Steuerrecht und Lohnpraxis lernst du meist im Job oder über eine lokale Qualifikation.",
  "service.paths.profession.accountant.languageNote":
    "Kundennahe Finanzrollen brauchen meist Deutsch auf B2 oder höher; internationale Controlling-Teams arbeiten manchmal auf Englisch.",
  "service.paths.profession.accountant.document.0":
    "Abschlusszeugnis und Notenspiegel",
  "service.paths.profession.accountant.document.1":
    "Lebenslauf mit System- und Reporting-Erfahrung",
  "service.paths.profession.accountant.document.2":
    "Unterzeichnetes Stellenangebot oder Vertrag",
  "service.paths.profession.accountant.document.3":
    "Deutschzertifikat, falls die Stelle es verlangt",
  "service.paths.profession.chef.label": "Koch / Gastronomiefachkraft",
  "service.paths.profession.chef.shortLabel": "Koch",
  "service.paths.profession.chef.group": "Gastronomie",
  "service.paths.profession.chef.summary":
    "Arbeite in Restaurants, Hotels oder im Catering. Gastronomie ist für die meisten Stellen kein reglementierter Beruf, aber ein anerkannter Berufsabschluss und Deutschgrundkenntnisse erleichtern die Einstellung.",
  "service.paths.profession.chef.recognitionBody":
    "Die meisten Kochstellen sind nicht reglementiert. Wenn du eine formale Berufsausbildung hast, kann die Anerkennung deiner Qualifikation durch die zuständige Kammer (IHK/HWK) der Visumakte helfen. Für Arbeitgeber zählen praktische Erfahrung und ein Probetag oft mehr.",
  "service.paths.profession.chef.languageNote":
    "Küchendeutsch ist praktisch; A2–B1 hilft bei Hygieneanweisungen, Dienstplänen und Teamarbeit. Einige internationale Hotels arbeiten auf Englisch.",
  "service.paths.profession.chef.document.0":
    "Berufsabschluss oder Nachweis der Berufserfahrung",
  "service.paths.profession.chef.document.1": "Lebenslauf und Referenzen",
  "service.paths.profession.chef.document.2":
    "Unterzeichnetes Stellenangebot oder Ausbildungsvertrag",
  "service.paths.profession.chef.document.3":
    "Deutschzertifikat, falls erforderlich",
  "service.paths.profession.electrician.label": "Elektriker / Handwerksberuf",
  "service.paths.profession.electrician.shortLabel": "Elektriker",
  "service.paths.profession.electrician.group": "Handwerk",
  "service.paths.profession.electrician.summary":
    "Arbeite als Elektriker oder in einem verwandten Handwerksberuf. Elektroarbeiten sind in Deutschland reglementiert und brauchen meist eine Anerkennung durch die Handwerkskammer.",
  "service.paths.profession.electrician.recognitionTitle":
    "Lass deinen Handwerksberuf bei der Handwerkskammer anerkennen",
  "service.paths.profession.electrician.recognitionBody":
    "Elektroarbeiten sind reglementiert. Beantrage die Anerkennung deiner Qualifikation bei der zuständigen Handwerkskammer (HWK). Die Kammer kann eine Ausgleichsmaßnahme, eine Anpassungszeit oder eine Arbeitsprobe verlangen und legt das Deutschniveau fest — oft B1. Beginne keine selbstständige Arbeit vor dem Anerkennungsbescheid.",
  "service.paths.profession.electrician.languageNote":
    "Kammer und Arbeitgeber erwarten meist mindestens B1 Deutsch für Sicherheitsanweisungen und Kundenkontakt.",
  "service.paths.profession.electrician.document.0":
    "Berufsabschluss und Ausbildungsnachweis",
  "service.paths.profession.electrician.document.1":
    "Nachweis praktischer Berufserfahrung",
  "service.paths.profession.electrician.document.2": "Deutschzertifikat",
  "service.paths.profession.electrician.document.3":
    "Schriftverkehr zur Anerkennung mit der Handwerkskammer",
  "service.paths.profession.general.label": "Anderer Beruf / nicht aufgeführt",
  "service.paths.profession.general.shortLabel": "Andere",
  "service.paths.profession.general.group": "Andere",
  "service.paths.profession.general.summary":
    "Ein Startpfad für einen Beruf, den wir noch nicht abdecken. Er nutzt den offiziellen Quick-Check, das Anerkennungsportal und die Visumübersicht, damit du deinen eigenen Weg bestätigen kannst.",
  "service.paths.profession.general.recognitionBody":
    "Für deine Rolle haben wir noch keine berufsspezifische Regel. Prüfe im offiziellen Anerkennungsportal, ob deine Qualifikation reglementiert ist, und bestätige den Visumweg mit dem Quick-Check. Eine ZAB-Zeugnisbewertung kann trotzdem helfen.",
  "service.paths.profession.general.languageNote":
    "Das Sprachniveau hängt von Beruf, Arbeitgeber und Anerkennungsbehörde ab. Kläre es, bevor du eine Prüfung buchst.",
  "service.paths.profession.general.document.0":
    "Qualifikationszeugnisse und Notenspiegel",
  "service.paths.profession.general.document.1": "Lebenslauf",
  "service.paths.profession.general.document.2": "Reisepass",
  "service.paths.profession.general.document.3":
    "Stellenangebot, Zulassungsbescheid oder Ausbildungsvertrag",

  /* ---------- Spielerische Wege: Länder ---------- */
  "service.paths.country.EG.label": "Ägypten",
  "service.paths.country.EG.labelDative": "Ägypten",
  "service.paths.country.EG.note":
    "Ägypten ist kein Vertragsstaat des Haager Apostille-Übereinkommens; ägyptische öffentliche Urkunden müssen daher in der Regel durch die Deutsche Botschaft Kairo legalisiert werden. Üblich sind eine Vorbeglaubigung durch das ägyptische Außenministerium, eine deutsche Übersetzung durch eine von der Botschaft anerkannte Übersetzerin bzw. einen anerkannten Übersetzer oder durch eine in Deutschland vereidigte Übersetzerin bzw. einen vereidigten Übersetzer und anschließend die Legalisation durch die Botschaft. Kläre die genaue Dokumentenliste, die Übersetzungsanforderungen und die Terminvergabe mit der Behörde, die deine Dokumente entgegennimmt, und mit der Deutschen Botschaft Kairo, bevor du für Übersetzungen oder die Legalisation zahlst.",
  "service.paths.country.SY.label": "Syrien",
  "service.paths.country.SY.labelDative": "Syrien",
  "service.paths.country.SY.note":
    "Syrien ist kein Vertragsstaat des Apostille-Übereinkommens, daher brauchen syrische öffentliche Dokumente in der Regel eine konsularische Legalisation statt einer Apostille. Die Deutsche Botschaft Beirut legalisiert derzeit nur bestimmte syrische Personenstandsurkunden und verlangt dafür eine Vorbeglaubigung durch das syrische Außenministerium sowie eine deutsche Übersetzung; Universitätsdiplome und andere Zeugnisse werden dort nicht legalisiert. Kläre die genaue Dokumentenliste mit der Empfängerbehörde und der deutschen Auslandsvertretung, bevor du für Übersetzungen oder die Legalisation zahlst.",
  "service.paths.country.MA.label": "Marokko",
  "service.paths.country.MA.labelDative": "Marokko",
  "service.paths.country.MA.note":
    "Deutschland hat gegen den Beitritt Marokkos zum Haager Apostille-Übereinkommen Einspruch eingelegt; eine marokkanische Apostille ersetzt für deutsche Behörden keine Legalisation. Marokkanische Urkunden müssen in der Regel zunächst durch marokkanische Behörden vorbeglaubigt und dann von der Deutschen Botschaft in Rabat legalisiert werden; manche einfache Bescheinigungen werden nicht legalisiert. Kläre die genaue Dokumentenliste und die nötigen Übersetzungen mit der Behörde, die deine Dokumente entgegennimmt, und mit der deutschen Auslandsvertretung.",
  "service.paths.country.TN.label": "Tunesien",
  "service.paths.country.TN.labelDative": "Tunesien",
  "service.paths.country.TN.note":
    "Tunesien ist dem Apostille-Übereinkommen beigetreten, Deutschland hat jedoch Einspruch gegen den Beitritt eingelegt; das Übereinkommen gilt daher nicht zwischen Deutschland und Tunesien. Tunesische öffentliche Urkunden für den Gebrauch in Deutschland müssen in der Regel von der Deutschen Botschaft in Tunis legalisiert werden, meist nach Vorbeglaubigung durch die zuständigen tunesischen Stellen. Kläre mit der deutschen Behörde, die deine Dokumente entgegennimmt, welche Dokumente sie genau verlangt, ob für deinen Zweck eine Legalisation nötig ist und welche Übersetzungen verlangt werden.",
  "service.paths.country.DZ.label": "Algerien",
  "service.paths.country.DZ.labelDative": "Algerien",
  "service.paths.country.DZ.note":
    "Deutschland hat gegen den Beitritt Algeriens zum Apostille-Übereinkommen Einspruch eingelegt, sodass das Übereinkommen zwischen beiden Staaten keine Anwendung findet; plane daher mit einer konsularischen Legalisation statt einer Apostille. Algerische Personenstandsurkunden müssen in der Regel zuerst vom algerischen Außenministerium vorbeglaubigt und anschließend von der Deutschen Botschaft in Algier legalisiert werden. Sie müssen als vollständige französischsprachige Abschriften aus dem Personenstandsregister vorliegen; algerische Schul- und Hochschulzeugnisse sowie Übersetzungen legalisiert die Botschaft nicht. Kläre die genaue Dokumentenliste mit der deutschen Behörde, die deine Dokumente entgegennimmt, und mit der Botschaft, bevor du Übersetzungen in Auftrag gibst oder Zahlungen leistest.",
  "service.paths.country.LB.label": "Libanon",
  "service.paths.country.LB.labelDative": "dem Libanon",
  "service.paths.country.LB.note":
    "Der Libanon ist nicht Vertragspartei des Haager Apostille-Übereinkommens; Dokumente aus dem Libanon müssen daher in der Regel durch die Deutsche Botschaft Beirut legalisiert werden, statt eine Apostille zu erhalten. Viele Urkunden müssen zuvor von der zuständigen libanesischen Behörde und dem Außenministerium vorbeglaubigt werden, und meist ist zusätzlich eine deutsche Übersetzung erforderlich. Kläre mit der deutschen Behörde, die deine Dokumente entgegennimmt, oder mit der Botschaft, welche Dokumente und Übersetzungen genau erforderlich sind.",
  "service.paths.country.unknownLabel": "dein Land",
  "service.paths.country.unknownDative": "deinem Land",
  "service.paths.country.default.note":
    "Prüfe in der HCCH-Statustabelle, ob dein Land Apostillen ausstellt oder ob die deutsche Auslandsvertretung eine konsularische Legalisation verlangt. Die Anforderungen hängen vom Dokument und von der anfragenden Behörde ab.",

  /* ---------- Spielerische Wege: Ziele ---------- */
  "service.paths.goal.work.label":
    "Ich habe (oder möchte) ein qualifiziertes Stellenangebot",
  "service.paths.goal.work.shortLabel": "Arbeit",
  "service.paths.goal.work.description":
    "Du möchtest mit einem Arbeitsvertrag ankommen und ein Fachkräftevisum oder die Blaue Karte EU beantragen.",
  "service.paths.goal.jobseeker.label":
    "Ich möchte zuerst ankommen und dann Arbeit suchen",
  "service.paths.goal.jobseeker.shortLabel": "Jobsuche",
  "service.paths.goal.jobseeker.description":
    "Du möchtest mit der Chancenkarte oder einem anderen Weg für die Jobsuche eine qualifizierte Stelle in Deutschland suchen.",
  "service.paths.goal.study.label":
    "Ich möchte an einer deutschen Hochschule studieren",
  "service.paths.goal.study.shortLabel": "Studium",
  "service.paths.goal.study.description":
    "Du möchtest an einer deutschen Hochschule zugelassen werden und ein Studentenvisum beantragen.",
  "service.paths.goal.vocational.label": "Ich möchte eine Ausbildung beginnen",
  "service.paths.goal.vocational.shortLabel": "Ausbildung",
  "service.paths.goal.vocational.description":
    "Du möchtest einen dualen oder schulischen Ausbildungsplatz finden und das passende Visum beantragen.",

  /* ---------- Spielerische Wege: offizielle Quellen ---------- */
  "service.paths.source.miigHome.label":
    "Make it in Germany — Portal der Bundesregierung",
  "service.paths.source.miigQuickCheck.label":
    "Make it in Germany — Quick-Check",
  "service.paths.source.miigVisaTypes.label":
    "Make it in Germany — Überblick über die Visaarten",
  "service.paths.source.miigVisaApply.label":
    "Make it in Germany — So beantragst du ein Visum",
  "service.paths.source.miigChancenkarte.label":
    "Make it in Germany — Chancenkarte (Opportunity Card)",
  "service.paths.source.miigRecognition.label":
    "Make it in Germany — Anerkennung von Qualifikationen",
  "service.paths.source.miigFirstSteps.label":
    "Make it in Germany — Erste Schritte in Deutschland",
  "service.paths.source.miigJobSearch.label":
    "Make it in Germany — Jobsuche und Bewerbung",
  "service.paths.source.miigJobBoard.label": "Make it in Germany — Jobbörse",
  "service.paths.source.miigStudy.label":
    "Make it in Germany — Studieren in Deutschland",
  "service.paths.source.miigAusbildung.label":
    "Make it in Germany — Ausbildung in Deutschland",
  "service.paths.source.anerkennungPortal.label":
    "Anerkennung in Deutschland — offizielles Anerkennungsportal",
  "service.paths.source.zab.label":
    "ZAB — Zeugnisbewertung für ausländische Qualifikationen",
  "service.paths.source.bamf.label":
    "BAMF — Bundesamt für Migration und Flüchtlinge",
  "service.paths.source.auswaertigesAmt.label":
    "Auswärtiges Amt — deutsche Auslandsvertretungen",
  "service.paths.source.hcchApostille.label":
    "HCCH — Statustabelle des Apostille-Übereinkommens",
  "service.paths.source.aaApostilleConvention.label":
    "Auswärtiges Amt — Haager Apostille-Übereinkommen und deutsche Einsprüche",
  "service.paths.source.missionEgypt.label":
    "Deutsche Botschaft Kairo — Legalisation",
  "service.paths.source.missionSyria.label":
    "Deutsche Botschaft Beirut — Legalisation syrischer Urkunden",
  "service.paths.source.missionMorocco.label":
    "Deutsche Botschaft Rabat — Legalisation marokkanischer Urkunden",
  "service.paths.source.missionTunisia.label":
    "Deutsche Botschaft Tunis — Legalisation tunesischer Urkunden",
  "service.paths.source.missionAlgeria.label":
    "Deutsche Botschaft Algier — Legalisation",
  "service.paths.source.missionLebanon.label":
    "Deutsche Botschaft Beirut — Legalisation libanesischer Urkunden",
  "service.paths.source.arbeitsagentur.label":
    "Bundesagentur für Arbeit — Jobsuche",
  "service.paths.source.daad.label":
    "DAAD — Studium und Forschung in Deutschland",
  "service.paths.source.hochschulkompass.label":
    "Hochschulkompass — Studiengänge deutscher Hochschulen",
  "service.paths.source.bmg.label": "Bundesministerium für Gesundheit",
  "service.paths.source.bzst.label":
    "Bundeszentralamt für Steuern — Steueridentifikationsnummer",

  /* ---------- Spielerische Wege: veränderliche Fakten ---------- */
  "service.paths.claim.blueCardSalary.label":
    "Gehaltsschwelle der Blauen Karte EU",
  "service.paths.claim.blueCardSalary.value": "50.700 € brutto pro Jahr",
  "service.paths.claim.blueCardSalary.detail":
    "Die allgemeine Schwelle für 2026.",
  "service.paths.claim.blueCardSalary.fallback":
    "die aktuelle allgemeine Gehaltsschwelle der Blauen Karte EU",
  "service.paths.claim.blueCardShortageSalary.label":
    "Reduzierte Schwelle der Blauen Karte EU",
  "service.paths.claim.blueCardShortageSalary.value":
    "45.934,20 € brutto pro Jahr",
  "service.paths.claim.blueCardShortageSalary.detail":
    "Für Engpassberufe, Berufseinsteiger mit Abschluss und IT-Spezialisten im Jahr 2026.",
  "service.paths.claim.blueCardShortageSalary.fallback":
    "die aktuelle reduzierte Gehaltsschwelle der Blauen Karte EU",
  "service.paths.claim.chancenkartePoints.label":
    "Erforderliche Punkte für die Chancenkarte",
  "service.paths.claim.chancenkartePoints.value": "6 Punkte",
  "service.paths.claim.chancenkartePoints.detail":
    "Das Minimum auf dem Punkteweg.",
  "service.paths.claim.chancenkartePoints.fallback":
    "die aktuelle Mindestpunktzahl",
  "service.paths.claim.chancenkarteDuration.label":
    "Jobsuche-Zeitraum der Chancenkarte",
  "service.paths.claim.chancenkarteDuration.value": "bis zu 12 Monate",
  "service.paths.claim.chancenkarteDuration.detail":
    "Prüfe die Dauer auf deiner Karte und deinem Visum.",
  "service.paths.claim.chancenkarteDuration.fallback":
    "der von der deutschen Auslandsvertretung festgelegte Jobsuche-Zeitraum",
  "service.paths.claim.chancenkarteWork.label":
    "Erlaubte Arbeit mit der Chancenkarte",
  "service.paths.claim.chancenkarteWork.value":
    "Teilzeitarbeit und Probearbeit innerhalb der Grenzen der Karte",
  "service.paths.claim.chancenkarteWork.detail":
    "Frage die deutsche Auslandsvertretung nach den aktuellen Stunden- und Probearbeitsgrenzen, bevor du auf dieses Einkommen setzt.",
  "service.paths.claim.chancenkarteWork.fallback":
    "die auf deiner Chancenkarte vermerkten Arbeitsregeln",

  /* ---------- Spielerische Wege: Schritte ---------- */
  "service.paths.step.quick-check.title": "Mach den offiziellen Quick-Check",
  "service.paths.step.quick-check.body":
    "Beantworte den Quick-Check der Bundesregierung für dein Vorhaben: Arbeit, Studium, Ausbildung, Unternehmensgründung oder Forschung. Er bestätigt, welcher Visumweg zu deiner Situation passt, bevor du Geld für Dokumente oder Kurse ausgibst.",
  "service.paths.step.quick-check.document.0":
    "Deine Antworten im Quick-Check (Screenshot oder PDF)",
  "service.paths.step.aps-certificate.title": "Beantrage dein APS-Zertifikat",
  "service.paths.step.aps-certificate.body":
    "{note} Die APS prüft deine akademischen Unterlagen, bevor eine deutsche Auslandsvertretung oder Hochschule sie bearbeitet. Starte früh — der Prozess umfasst Dokumentenprüfungen und in einigen Fällen ein Interview.",
  "service.paths.step.aps-certificate.document.0":
    "Akademische Notenspiegel und Zeugnisse",
  "service.paths.step.aps-certificate.document.1": "Kopie des Reisepasses",
  "service.paths.step.aps-certificate.document.2":
    "APS-Antragsformular und Gebührenbeleg",
  "service.paths.step.apostille-documents.title":
    "Lass deine amtlichen Dokumente apostillieren",
  "service.paths.step.apostille-documents.body":
    "Dokumente aus {country} können in der Regel apostilliert werden. {note} Frage bei jeder Empfängerbehörde nach, welche Dokumente sie braucht und ob zusätzlich eine beglaubigte deutsche Übersetzung nötig ist. Eine Apostille bestätigt die Unterschrift, nicht den Inhalt des Dokuments.",
  "service.paths.step.apostille-documents.document.0":
    "Geburtsurkunde (falls erforderlich)",
  "service.paths.step.apostille-documents.document.1":
    "Abschlusszeugnisse und Notenspiegel",
  "service.paths.step.apostille-documents.document.2":
    "Polizeiliches Führungszeugnis oder andere von der Behörde verlangte Bescheinigungen",
  "service.paths.step.apostille-documents.document.3":
    "Beglaubigte deutsche Übersetzungen, falls erforderlich",
  "service.paths.step.legalise-documents.title":
    "Lass deine Dokumente bei der deutschen Auslandsvertretung legalisieren",
  "service.paths.step.legalise-documents.body":
    "{note} Die deutsche Auslandsvertretung bestätigt die Echtheit der vorangehenden Unterschriften und Siegel. Buche den Termin bei der Auslandsvertretung und bezahle Übersetzungen erst, wenn die benötigte Dokumentenliste geklärt ist.",
  "service.paths.step.legalise-documents.document.0":
    "Originaldokumente und Kopien",
  "service.paths.step.legalise-documents.document.1":
    "Deutsche Übersetzungen nach den Vorgaben der Auslandsvertretung (beglaubigt oder beeidigt, falls verlangt)",
  "service.paths.step.legalise-documents.document.2":
    "Terminbestätigung der deutschen Auslandsvertretung",
  "service.paths.step.check-document-authentication.title":
    "Prüfe, wie du deine Dokumente beglaubigen lässt",
  "service.paths.step.check-document-authentication.body":
    "{note} Beginne mit der HCCH-Statustabelle und der deutschen Auslandsvertretung, die für dein Wohnsitzland zuständig ist. Zahle nicht für eine Legalisation, bis die Empfängerbehörde bestätigt, was sie braucht.",
  "service.paths.step.check-document-authentication.document.0":
    "Liste der von der Behörde verlangten Dokumente",
  "service.paths.step.check-document-authentication.document.1":
    "Kopie des Reisepasses",
  "service.paths.step.check-document-authentication.document.2":
    "Checkliste der deutschen Auslandsvertretung",
  "service.paths.step.recognitionStudy.title":
    "Prüfe deine Zeugnisse für die Hochschulzulassung",
  "service.paths.step.recognitionStudy.body":
    "Deutsche Hochschulen und uni-assist prüfen dein Schulabschlusszeugnis und deinen bisherigen Abschluss. Für einen ausländischen Abschluss kann eine ZAB-Bewertung nötig sein, und einige Studiengänge verlangen eine fachliche Bewertung. Bestätige die Dokumentenliste vor der Bewerbung mit jeder Hochschule.",
  "service.paths.step.recognitionStudy.document.0": "Schulabschlusszeugnis",
  "service.paths.step.recognitionStudy.document.1":
    "Abschlusszeugnis und Notenspiegel",
  "service.paths.step.recognitionStudy.document.2":
    "ZAB-Bewertung, falls verlangt",
  "service.paths.step.recognitionStudy.document.3":
    "Beglaubigte Übersetzungen, falls erforderlich",
  "service.paths.step.recognition.title.required":
    "Lass deine Qualifikation anerkennen",
  "service.paths.step.recognition.title.recommended":
    "Hol dir eine Zeugnisbewertung (empfohlen)",
  "service.paths.step.recognition.title.check":
    "Prüfe, ob deine Qualifikation anerkannt werden muss",
  "service.paths.step.language-exam.title":
    "Buche die Sprachprüfung, die dein Weg verlangt",
  "service.paths.step.language-exam.body":
    "{note} Die Anforderungen hängen von Beruf, Arbeitgeber, Anerkennungsbehörde und Visumweg ab. Bestätige das genaue Niveau schriftlich, bevor du einen Kurs oder eine Prüfung buchst. Anerkannte Zertifikate sind unter anderem Goethe, telc, TestDaF und ÖSD — je nachdem, wer sie verlangt.",
  "service.paths.step.language-exam.document.0":
    "Anmeldebestätigung oder Prüfungsergebnis",
  "service.paths.step.language-exam.document.1":
    "Die schriftliche Sprachanforderung der Behörde",
  "service.paths.step.job-offer.title":
    "Sichere dir ein qualifiziertes Stellenangebot",
  "service.paths.step.job-offer.body":
    "Deine Stelle muss zu deiner Qualifikation passen. Frage deinen Arbeitgeber, ob er das beschleunigte Fachkräfteverfahren nutzt; dabei startet der Arbeitgeber das Verfahren bei der örtlichen Ausländerbehörde. Ein Jobtitel allein reicht nicht — Aufgaben und Gehalt müssen zum Visumweg passen.",
  "service.paths.step.job-offer.document.0":
    "Arbeitsvertrag oder unterzeichnetes Stellenangebot",
  "service.paths.step.job-offer.document.1": "Stellenbeschreibung und Aufgaben",
  "service.paths.step.job-offer.document.2":
    "Nachweis, dass die Stelle zu deiner Qualifikation passt",
  "service.paths.step.work.apply-visa.title":
    "Beantrage eine Blaue Karte EU oder ein Fachkräftevisum",
  "service.paths.step.work.apply-visa.titleNoBlueCard":
    "Beantrage ein Fachkräftevisum",
  "service.paths.step.work.apply-visa.body":
    "Beantrage das Visum bei der deutschen Auslandsvertretung, die für dein Wohnsitzland zuständig ist. Der Weg hängt von Qualifikation, Gehalt und Beruf ab. Prüfe die aktuelle Gehaltsschwelle, bevor du einen Vertrag unterschreibst, und bewahre Anerkennungs- oder ZAB-Dokumente zusammen mit deinem Reisepass auf.",
  "service.paths.step.work.apply-visa.document.0":
    "Reisepass und biometrische Fotos",
  "service.paths.step.work.apply-visa.document.1": "Ausgefüllter Visumantrag",
  "service.paths.step.work.apply-visa.document.2":
    "Stellenangebot oder Arbeitsvertrag",
  "service.paths.step.work.apply-visa.document.3":
    "Anerkannte Qualifikation oder ZAB-Bewertung",
  "service.paths.step.work.apply-visa.document.4": "Sprachnachweis",
  "service.paths.step.work.apply-visa.document.5":
    "Krankenversicherung für die erste Zeit",
  "service.paths.step.chancenkarte-check.title":
    "Prüfe, ob die Chancenkarte zu dir passt",
  "service.paths.step.chancenkarte-check.body":
    "Mit der Chancenkarte kannst du nach Deutschland einreisen, um Arbeit zu suchen. Du brauchst eine anerkannte Qualifikation oder den Punkteweg, Deutsch oder Englisch auf dem geforderten Grundniveau und einen Nachweis, dass du deinen Lebensunterhalt decken kannst. Nutze den offiziellen Quick-Check, bevor du für etwas zahlst.",
  "service.paths.step.chancenkarte-check.document.0":
    "Qualifikationsunterlagen",
  "service.paths.step.chancenkarte-check.document.1": "Sprachzertifikat",
  "service.paths.step.chancenkarte-check.document.2": "Lebenslauf",
  "service.paths.step.chancenkarte-check.document.3": "Finanzierungsnachweis",
  "service.paths.step.chancenkarte-funds.title":
    "Sorge für einen Finanzierungsnachweis",
  "service.paths.step.chancenkarte-funds.body":
    "Du musst nachweisen, dass du deinen Lebensunterhalt während der Jobsuche decken kannst. Anerkannt sind zum Beispiel ein Sperrkonto, eine Verpflichtungserklärung oder andere Nachweise, die die deutsche Auslandsvertretung akzeptiert. Kläre den aktuellen Betrag und anerkannte Anbieter mit deiner Auslandsvertretung — die Summe ändert sich mit der Zeit.",
  "service.paths.step.chancenkarte-funds.document.0":
    "Sperrkonto-Bestätigung, Verpflichtungserklärung oder anderer anerkannter Nachweis",
  "service.paths.step.chancenkarte-funds.document.1":
    "Kontoauszüge, falls verlangt",
  "service.paths.step.jobseeker.apply-visa.title": "Beantrage die Chancenkarte",
  "service.paths.step.jobseeker.apply-visa.body":
    "Beantrage sie bei der deutschen Auslandsvertretung, die für dein Wohnsitzland zuständig ist. Die Karte wird für einen begrenzten Jobsuche-Zeitraum ausgestellt; prüfe die aktuelle Dauer und die Regeln für Teilzeitarbeit und Probearbeit, bevor du Flüge buchst.",
  "service.paths.step.jobseeker.apply-visa.document.0":
    "Reisepass und biometrische Fotos",
  "service.paths.step.jobseeker.apply-visa.document.1":
    "Ausgefüllter Chancenkarte-Antrag",
  "service.paths.step.jobseeker.apply-visa.document.2":
    "Qualifikationsunterlagen oder Punktenachweis",
  "service.paths.step.jobseeker.apply-visa.document.3": "Finanzierungsnachweis",
  "service.paths.step.jobseeker.apply-visa.document.4":
    "Krankenversicherung für die erste Zeit",
  "service.paths.step.university-admission.title":
    "Erhalte die Zulassung an einer deutschen Hochschule",
  "service.paths.step.university-admission.body":
    "Bewirb dich je nach Studiengang direkt oder über uni-assist. Prüfe, ob dein Schulabschluss oder dein Abschluss anerkannt wird und ob der Studiengang Deutsch oder Englisch verlangt. Bewahre den Zulassungsbescheid und die Sprachanforderung des Studiengangs für die Visumakte auf.",
  "service.paths.step.university-admission.document.0": "Schulabschlusszeugnis",
  "service.paths.step.university-admission.document.1":
    "Notenspiegel des Studiums",
  "service.paths.step.university-admission.document.2": "Sprachzertifikat",
  "service.paths.step.university-admission.document.3":
    "Lebenslauf und Motivationsschreiben, falls verlangt",
  "service.paths.step.university-admission.document.4": "Zulassungsbescheid",
  "service.paths.step.proof-of-funds.title":
    "Richte dein Sperrkonto ein oder sichere dein Stipendium",
  "service.paths.step.proof-of-funds.body":
    "Wer ein Studentenvisum beantragt, braucht meist einen Finanzierungsnachweis für das erste Jahr. Üblich ist ein Sperrkonto; auch Stipendien oder eine Verpflichtungserklärung können zählen. Kläre den aktuellen Betrag und anerkannte Anbieter mit der deutschen Auslandsvertretung — er ändert sich mit der Zeit.",
  "service.paths.step.proof-of-funds.document.0":
    "Sperrkonto-Bestätigung oder Stipendienbescheid",
  "service.paths.step.proof-of-funds.document.1":
    "Verpflichtungserklärung, falls zutreffend",
  "service.paths.step.proof-of-funds.document.2":
    "Bankdaten für die Überweisung",
  "service.paths.step.study.apply-visa.title": "Beantrage ein Studentenvisum",
  "service.paths.step.study.apply-visa.body":
    "Beantrage das Visum bei der deutschen Auslandsvertretung, die für dein Wohnsitzland zuständig ist — mit Zulassungsbescheid, Finanzierungsnachweis, Krankenversicherung und Sprachzertifikat. Prüfe vor dem Termin, ob dein Abschluss eine ZAB-Bewertung braucht.",
  "service.paths.step.study.apply-visa.document.0":
    "Reisepass und biometrische Fotos",
  "service.paths.step.study.apply-visa.document.1": "Zulassungsbescheid",
  "service.paths.step.study.apply-visa.document.2": "Finanzierungsnachweis",
  "service.paths.step.study.apply-visa.document.3": "Krankenversicherung",
  "service.paths.step.study.apply-visa.document.4": "Sprachzertifikat",
  "service.paths.step.study.apply-visa.document.5":
    "ZAB-Bewertung, falls erforderlich",
  "service.paths.step.training-place.title": "Finde einen Ausbildungsplatz",
  "service.paths.step.training-place.body":
    "Suche in der offiziellen Jobbörse und bewirb dich früh. Deine Schulzeugnisse und dein Deutschniveau müssen die Anforderungen des Arbeitgebers erfüllen; manche Berufe verlangen zusätzlich die Anerkennung deines bisherigen Berufsabschlusses. Ein Ausbildungsvertrag ist die Grundlage für das Visum.",
  "service.paths.step.training-place.document.0":
    "Ausbildungsvertrag oder unterzeichnetes Angebot",
  "service.paths.step.training-place.document.1":
    "Schulzeugnisse und Lebenslauf",
  "service.paths.step.training-place.document.2": "Deutschzertifikat",
  "service.paths.step.training-place.document.3":
    "Anerkennungsbescheid, falls der Beruf ihn verlangt",
  "service.paths.step.vocational.apply-visa.title":
    "Beantrage ein Ausbildungsvisum",
  "service.paths.step.vocational.apply-visa.body":
    "Du brauchst einen Ausbildungsvertrag und das Sprachniveau, das dein Arbeitgeber und die deutsche Auslandsvertretung verlangen. Prüfe vor der Antragstellung, ob dein bisheriger Abschluss anerkannt werden muss, und bewahre den Schriftverkehr zur Anerkennung bei deinen Visumunterlagen auf.",
  "service.paths.step.vocational.apply-visa.document.0":
    "Reisepass und biometrische Fotos",
  "service.paths.step.vocational.apply-visa.document.1": "Ausbildungsvertrag",
  "service.paths.step.vocational.apply-visa.document.2": "Schulzeugnisse",
  "service.paths.step.vocational.apply-visa.document.3": "Sprachzertifikat",
  "service.paths.step.vocational.apply-visa.document.4":
    "Anerkennungsbescheid, falls erforderlich",
  "service.paths.step.vocational.apply-visa.document.5":
    "Krankenversicherung für die erste Zeit",
  "service.paths.step.arrival-prep.title": "Bereite deine erste Woche vor",
  "service.paths.step.arrival-prep.body":
    "Kläre kurzfristige Unterkunft, Reise und Krankenversicherung, bevor du fliegst. Bewahre digitale und ausgedruckte Kopien von Reisepass, Visum, Vertrag und Versicherung auf. Speichere Adresse und Öffnungszeiten deines örtlichen Bürgeramts.",
  "service.paths.step.arrival-prep.document.0": "Reisepass und Visum",
  "service.paths.step.arrival-prep.document.1": "Reise- und Unterkunftsbuchung",
  "service.paths.step.arrival-prep.document.2": "Krankenversicherungsnachweis",
  "service.paths.step.arrival-prep.document.3":
    "Kopien deines Vertrags und deiner Zeugnisse",
  "service.paths.step.anmeldung.title": "Melde deinen Wohnsitz an (Anmeldung)",
  "service.paths.step.anmeldung.body":
    "Melde dich nach dem Einzug beim örtlichen Bürgeramt an. Du brauchst deinen Reisepass, dein Visum oder deinen Aufenthaltstitel und eine Wohnungsgeberbestätigung. Buche den Termin früh — die Wartezeiten unterscheiden sich je nach Stadt.",
  "service.paths.step.anmeldung.document.0": "Reisepass",
  "service.paths.step.anmeldung.document.1": "Wohnungsgeberbestätigung",
  "service.paths.step.anmeldung.document.2":
    "Mietvertrag oder Einzugsbestätigung",
  "service.paths.step.residence-permit.title":
    "Beantrage deinen Aufenthaltstitel",
  "service.paths.step.residence-permit.body":
    "Buche einen Termin bei der örtlichen Ausländerbehörde, bevor dein Visum abläuft. Bring deinen Reisepass, ein biometrisches Foto, deine Versicherung, Einkommens- oder Finanzierungsnachweise und deine Qualifikationsunterlagen mit. Der Termin kommt nicht automatisch — buche ihn, sobald du deine Anmeldung hast.",
  "service.paths.step.residence-permit.document.0": "Reisepass und Visum",
  "service.paths.step.residence-permit.document.1": "Biometrisches Foto",
  "service.paths.step.residence-permit.document.2": "Krankenversicherung",
  "service.paths.step.residence-permit.document.3":
    "Einkommens- oder Finanzierungsnachweis",
  "service.paths.step.residence-permit.document.4": "Qualifikationsunterlagen",
  "service.paths.step.residence-permit.document.5": "Anmeldebestätigung",
  "service.paths.step.admin-setup.title":
    "Richte Bank, Steuer-ID und Versicherung ein",
  "service.paths.step.admin-setup.body":
    "Eröffne ein deutsches Bankkonto, aktiviere deine Steueridentifikationsnummer (Steuer-ID) und bestätige deine Krankenversicherung. Manche Arbeitgeber brauchen deine Steuer-ID vor der ersten Lohnabrechnung. Bewahre deine Anmeldebestätigung auf — mehrere Stellen fragen danach.",
  "service.paths.step.admin-setup.document.0": "Anmeldebestätigung",
  "service.paths.step.admin-setup.document.1": "Reisepass",
  "service.paths.step.admin-setup.document.2":
    "Arbeitsvertrag oder Zulassungsbescheid",
  "service.paths.step.admin-setup.document.3":
    "Mitgliedsbescheinigung der Krankenversicherung",
  "service.paths.step.start-life.title":
    "Starte in Arbeit oder Studium und baue dein Netzwerk auf",
  "service.paths.step.start-life.body":
    "Mach einen Sprachkurs, tritt einem beruflichen Netzwerk oder einem lokalen Verein bei. Die ersten Monate sind leichter mit ein paar Menschen, die dir lokale Systeme erklären können. Bewahre Kopien jedes amtlichen Schreibens auf, bis du weißt, dass du sie nicht mehr brauchst.",
  "service.paths.step.start-life.document.0":
    "Deine erste Gehaltsabrechnung oder Immatrikulationsbescheinigung",
  "service.create.pricing.priceLocked":
    "Diese Leistung hat bereits eine Bestellung. Beschreibung, Bilder und Namen kannst du weiterhin ändern, Preise und die Paket- oder Kohortenstruktur sind jedoch gesperrt.",
  "service.booking.deliveryTime": "Lieferung in {days} Tagen",
  "service.create.media.highlighted": "Hervorgehobene Medien (zuerst sichtbar)",
  "service.create.media.firstBadge": "Zuerst",
  "service.create.media.uploadFirst": "Lade dein erstes Foto oder Video hoch",
  "service.create.media.imageRequired":
    "Füge mindestens ein Bild hinzu — es wird als Service-Vorschaubild in Suche und Social Shares verwendet.",
  "service.create.media.images": "Bilder",
  "service.create.media.videos": "Video",
  "service.create.media.highlightHint":
    "Wähle bei einem Foto oder Video „Zuerst anzeigen“, damit es Besucher als erstes sehen.",
  "service.create.media.showFirst": "Zuerst anzeigen",
  "service.create.media.addMedia": "Bilder oder Video hinzufügen",
  "service.timeline.attach": "Anhängen",
  "service.timeline.attachMedia": "Medien anhängen",
  "service.timeline.removeAttachment": "Anhang entfernen",
  "service.timeline.pinnedItems": "Angeheftet",
  "service.timeline.latestUpdates": "Neueste Updates",
  "service.timeline.pinPost": "Beitrag anheften",
  "service.timeline.unpinPost": "Beitrag lösen",
  "service.timeline.pinComment": "Kommentar anheften",
  "service.timeline.unpinComment": "Kommentar lösen",
  "service.timeline.deleteComment": "Löschen",
  "service.timeline.deleteCommentTitle": "Diesen Kommentar löschen?",
  "service.timeline.deleteCommentBody":
    "Der Kommentar von {name} und alle Antworten werden entfernt. Diese Aktion kann nicht rückgängig gemacht werden.",
  "service.timeline.deleteCommentConfirm": "Kommentar löschen",
  "service.timeline.deleteCommentCancel": "Kommentar behalten",

  /* ---------- Individual session calendar ---------- */
  "service.schedule.label": "Sitzungskalender",
  "service.schedule.hint":
    "Klicke auf ein Datum, um eine Sitzung hinzuzufügen; klicke das ausgewählte Datum erneut an, um sie zu entfernen. Eine Sitzung pro Tag. Die Zeiten gelten in deiner lokalen Zeitzone.",
  "service.schedule.total": "{sessions} · {hours} Std. gesamt",
  "service.schedule.hoursTotal": "{hours} Std. gesamt",
  "service.schedule.sessionOne": "1 Sitzung",
  "service.schedule.sessionMany": "{count} Sitzungen",
  "service.schedule.noSessions": "Keine Sitzungen geplant",
  "service.schedule.bulkTitle": "Gleiche Zeit an jedem Tag",
  "service.schedule.bulkHint":
    "Lege eine Start- und Endzeit fest und übernimm sie für alle geplanten Tage. Einzelne Tage kannst du danach unten anpassen.",
  "service.schedule.applyToAll": "Auf alle Tage anwenden",
  "service.schedule.bulkApplied": "{time} auf {count} Tage angewendet.",
  "service.schedule.selectedDay": "Sitzung am {date}",
  "service.schedule.selectedDayEmpty": "Keine Sitzung am {date}",
  "service.schedule.dayTotal": "{hours} Std. an diesem Tag",
  "service.schedule.dayEmptyHint":
    "Klicke ein Datum im Kalender an, um eine Sitzung zu planen.",
  "service.schedule.startTime": "Beginn",
  "service.schedule.endTime": "Ende",
  "service.schedule.invalidTime":
    "Die Endzeit muss nach der Startzeit liegen.",
  "service.schedule.addSession": "Sitzung an diesem Tag hinzufügen",
  "service.schedule.removeSession": "Sitzung um {time} entfernen",
  "service.schedule.previousMonth": "Vorheriger Monat",
  "service.schedule.nextMonth": "Nächster Monat",
  "service.schedule.calendarAria": "Sitzungskalender für {month}",
  "service.schedule.dayAria": "{date}, Sitzung {range}",
  "service.schedule.dayAriaEmpty": "{date}, keine Sitzung",
  "service.schedule.meetingLink": "Statischer Meeting-Link",
  "service.schedule.meetingLinkHint":
    "Ein Link gilt für alle Sitzungen. Kunden sehen ihn auf der Leistungsseite und in ihrer Bestellung.",
  "service.schedule.meetingLinkPlaceholder":
    "https://meet.example.com/your-room",
  "service.schedule.meetingLinkInvalid":
    "Gib einen vollständigen Link mit http:// oder https:// ein.",
  "service.schedule.meetingLinkOpen": "Meeting-Link öffnen",
  "service.create.details.sessionsInvalid":
    "Jede geplante Sitzung braucht ein Datum und eine Endzeit nach der Startzeit.",
  "service.create.details.meetingLinkInvalid":
    "Der Meeting-Link muss eine vollständige http://- oder https://-URL sein.",
  "service.create.review.sessionsRow": "Sitzungskalender",
  "service.create.review.sessionsValue": "{sessions} · {hours} Std. gesamt",
  "service.create.review.sessionsNone": "Nicht geplant",
  "service.create.review.courseSessionsRow": "Kurszeitplan",
  "service.create.review.courseSessionsValue":
    "{sessions} · {hours} Std. gesamt",
  "service.create.review.firstSessionRow": "Erste Sitzung",
  "service.create.review.meetingLinkRow": "Meeting-Link",
  "service.create.success.scheduleHint":
    "Kunden sehen diese Termine und die Gesamtstunden auf deiner Leistungsseite.",
  "service.booking.scheduleTitle": "Sitzungsplan",
  "service.booking.meetingLink": "Meeting-Link öffnen",
  "service.create.review.saveLiveChanges": "Änderungen speichern (bleibt online)",
  "service.create.review.submitForReview": "Änderungen zur Prüfung einreichen",
  "service.create.review.liveReviewTitle": "Dieses Angebot für die Prüfung offline nehmen?",
  "service.create.review.liveReviewBody": "Mit dem Einreichen wird {title} offline genommen, während das Germany-Assist-Team es prüft. Speichere die Änderungen ohne Einreichung, damit das Angebot online bleibt.",
  "service.create.review.liveReviewConfirm": "Zur Prüfung einreichen",
  "service.create.review.keepLive": "Online lassen",
  "service.create.review.submitErrorTitle":
    "Wir konnten deine Leistung nicht speichern",
  "service.create.review.submitErrorHint":
    "Bitte korrigiere diese Punkte und versuche es erneut:",
  "service.create.review.saveFailedTitle":
    "Leistung konnte nicht gespeichert werden",
  "service.create.review.saveFailedFallback":
    "Wir konnten deine Leistung nicht speichern. Bitte versuche es erneut.",
};

export default messages;
