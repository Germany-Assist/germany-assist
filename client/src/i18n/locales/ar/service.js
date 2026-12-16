const messages = {
  /* ---------- كتالوج الخدمات ---------- */
  "service.catalogue.untitled": "خدمة بلا عنوان",
  "service.catalogue.noDescription": "لا يوجد وصف متاح بعد.",
  "service.catalogue.from": "ابتداءً من",
  "service.catalogue.upTo": "حتى {price}",
  "service.catalogue.priceOnRequest": "السعر عند الطلب",
  "service.catalogue.viewAria": "عرض {title}",
  "service.catalogue.viewProviderAria": "عرض {title} من {provider}",
  "service.catalogue.saveAria": "حفظ {title} في الخدمات المحفوظة",
  "service.catalogue.removeAria": "إزالة {title} من الخدمات المحفوظة",
  "service.catalogue.save": "حفظ في المحفوظات",
  "service.catalogue.remove": "إزالة من المحفوظات",
  "service.catalogue.verified": "موثّق",
  "service.catalogue.favoriteError":
    "تعذّر تحديث خدماتك المحفوظة. يرجى المحاولة مرة أخرى.",
  "service.catalogue.ratingAria":
    "التقييم {rating} من 5 بناءً على {count} مراجعة",
  "service.catalogue.imageAlt": "{title} من {provider}",

  /* ---------- مصطلحات مشتركة في الكتالوج ---------- */
  "service.common.new": "جديد",
  "service.common.free": "مجاني",
  "service.common.general": "عام",
  "service.common.session": "جلسة",
  "service.common.category": "الفئة",
  "service.common.openingChat": "جارٍ فتح المحادثة…",

  /* ---------- فئات الكتالوج المترجمة ---------- */
  "service.category.career-coaching": "التدريب المهني",
  "service.category.certificate-recognition": "الاعتراف بالشهادات",
  "service.category.german-language": "اللغة الألمانية",
  "service.category.translation-services": "خدمات الترجمة",
  "service.category.visa-immigration": "التأشيرات والهجرة",
  "service.category.recruitment-services": "خدمات التوظيف",
  "service.category.relocation-services": "خدمات الانتقال",
  "service.category.university-student-services": "خدمات طلاب الجامعات",
  "service.category.relocation": "الانتقال",
  "service.category.visa": "التأشيرة",

  /* ---------- الفئات الفرعية المترجمة للكتالوج ---------- */
  "service.subcategory.job-search-strategy-germany":
    "استراتيجية البحث عن عمل (ألمانيا)",
  "service.subcategory.relocation-support": "دعم الانتقال",
  "service.subcategory.bureaucracy-support": "دعم الإجراءات الحكومية",
  "service.subcategory.housing-search": "البحث عن سكن في ألمانيا",
  "service.subcategory.anmeldung-support": "دعم التسجيل (Anmeldung)",
  "service.subcategory.health-insurance-registration":
    "التسجيل في التأمين الصحي",
  "service.subcategory.bank-account-setup": "فتح حساب بنكي",
  "service.subcategory.utilities-setup": "إعداد شريحة الاتصال والمرافق",
  "service.subcategory.visa-file-preparation": "تحضير ملف التأشيرة",
  "service.subcategory.job-seeker-visa": "تأشيرة البحث عن عمل",
  "service.subcategory.student-visa-support": "دعم تأشيرة الطالب",
  "service.subcategory.business-german": "الألمانية للأعمال",
  "service.subcategory.career-coaching-general": "التدريب المهني",
  "service.subcategory.cv-cover-letter":
    "كتابة السيرة الذاتية وخطاب التقديم",
  "service.subcategory.job-interview-preparation":
    "التحضير لمقابلة العمل",
  "service.subcategory.private-lessons": "دروس خاصة",
  "service.subcategory.daad-support": "دعم طلبات DAAD",

  /* ---------- التصفية والبحث والترتيب ---------- */
  "service.filters.aria": "تصفية {label}",
  "service.filters.ariaWithValue": "تصفية {label}: {value}",
  "service.filters.reset": "إعادة تعيين {label}",
  "service.filters.category": "الفئة",
  "service.filters.rating": "التقييم",
  "service.filters.price": "السعر",
  "service.filters.priceAria": "تصفية السعر",
  "service.filters.priceAriaActive": "تصفية السعر (نشطة)",
  "service.filters.rangeTitle": "تحديد نطاق {label} (EUR)",
  "service.filters.minAria": "الحد الأدنى للسعر باليورو",
  "service.filters.maxAria": "الحد الأعلى للسعر باليورو",
  "service.filters.minPlaceholder": "الحد الأدنى €",
  "service.filters.maxPlaceholder": "الحد الأعلى €",
  "service.filters.done": "تم",
  "service.filters.open": "عوامل التصفية",
  "service.filters.openWithCount": "عوامل التصفية، {count} نشطة",
  "service.filters.sheetTitle": "تصفية الخدمات",
  "service.filters.close": "إغلاق عوامل التصفية",
  "service.filters.allCategories": "كل الفئات",
  "service.filters.anyRating": "أي تقييم",
  "service.filters.showResults": "عرض النتائج",
  "service.filters.rating4": "4 نجوم فأكثر",
  "service.filters.rating45": "4.5 نجوم فأكثر",
  "service.filters.rating3": "3 نجوم فأكثر",
  "service.filters.sortAria": "ترتيب الخدمات",
  "service.filters.sortAriaWithValue": "ترتيب الخدمات: {value}",
  "service.filters.sort": "الترتيب",
  "service.sort.recommended": "موصى به",
  "service.sort.newest": "الأحدث",
  "service.sort.topRated": "الأعلى تقييمًا",
  "service.sort.mostViewed": "الأكثر مشاهدة",
  "service.sort.titleAZ": "العنوان أ–ي",
  "service.hud.regionAria": "البحث في الخدمات وتصفيتها",
  "service.hud.searchLabel": "البحث عن خدمات",
  "service.hud.searchPlaceholder": "ابحث عن خدمات الانتقال…",
  "service.hud.searchAria": "البحث عن الخدمات حسب العنوان والوصف",
  "service.pagination.aria": "ترقيم صفحات الخدمات",
  "service.pagination.previous": "السابق",
  "service.pagination.next": "التالي",
  "service.pagination.previousAria": "الصفحة السابقة",
  "service.pagination.nextAria": "الصفحة التالية",
  "service.pagination.page": "الصفحة {current} من {total}",

  /* ---------- الملف العام للخدمة ---------- */
  "service.profile.loadError":
    "تعذّر تحميل هذه الخدمة. يرجى المحاولة مرة أخرى.",
  "service.profile.loading": "جارٍ تحميل الخدمة…",
  "service.profile.unavailable": "الخدمة غير متاحة",
  "service.profile.notFound": "لم يتم العثور على الخدمة",
  "service.profile.notFoundBody": "هذه الخدمة لم تعد متاحة.",
  "service.profile.accountLoading":
    "لا يزال حسابك قيد التحميل. يرجى المحاولة بعد قليل.",
  "service.profile.favoriteError":
    "تعذّر تحديث خدماتك المحفوظة. يرجى المحاولة مرة أخرى.",
  "service.profile.checkoutOptionError":
    "تعذّر بدء الدفع لهذا الخيار. يرجى المحاولة مرة أخرى.",
  "service.profile.checkoutError":
    "تعذّر بدء الدفع. تحقق من اتصالك وحاول مرة أخرى.",
  "service.profile.providerContactUnavailable":
    "بيانات التواصل مع مزوّد الخدمة غير متاحة حاليًا.",
  "service.profile.chatError":
    "تعذّر فتح استفسار حول هذه الخدمة. يرجى المحاولة مرة أخرى.",
  "service.profile.breadcrumbAria": "مسار التنقل",
  "service.profile.shareAria": "مشاركة هذه الخدمة",
  "service.profile.share": "مشاركة",
  "service.profile.eyebrow": "خدمة",
  "service.profile.addFavorite": "إضافة إلى المفضلة",
  "service.profile.removeFavorite": "إزالة من المفضلة",
  "service.profile.favorite": "المفضلة",
  "service.profile.saved": "محفوظة",
  "service.profile.viewProviderAria": "عرض ملف {provider}",
  "service.profile.by": "من",
  "service.profile.providedBy": "مقدَّم من",
  "service.profile.badgeHint":
    "مرّر فوق الشارة أو اضغط عليها لمعرفة معناها.",
  "service.profile.defaultProvider": "مزوّد خدمة Germany Assist",
  "service.profile.messageProvider": "اسأل عن هذه الخدمة",
  "service.profile.messageProviderOrder": "راسل المزوّد بخصوص طلبك",
  "service.profile.experience": "التجربة",
  "service.profile.ownerBanner": "أنت تشاهد إعلانك العام",
  "service.profile.ownerWorkspace": "العودة إلى مساحة العمل",
  "service.profile.ownerEdit": "تعديل الخدمة",
  "service.profile.adminPreview": "معاينة المشرف",
  "service.profile.adminOpen": "فتح عرض المشرف",
  "service.profile.clientOnlyNote":
    "أنت مسجّل الدخول بحساب مقدّم خدمة أو مشرف. الحجز والمفضلة والاستفسارات متاحة بحساب عميل.",
  "service.profile.accountError":
    "تعذّر تحميل بيانات حسابك. حاول مرة أخرى لرؤية خيارات الحجز.",
  "service.profile.actionNotAllowed": "هذا الإجراء غير متاح لحسابك.",
  "service.profile.bookingStepsTitle": "كيف يتم الحجز",
  "service.profile.bookingStepProtect":
    "تبقى دفعتك محمية حتى تؤكد التسليم. وإذا لم يُفتح نزاع، تُفرج عنها بعد فترة المراجعة البالغة 14 يومًا.",
  "service.profile.bookingStepAccept":
    "لدى مقدّم الخدمة 3 أيام لقبول الطلب أو رفضه. إذا رفضه أو لم يرد، يُلغى الطلب ويُسترد المبلغ تلقائيًا.",
  "service.profile.bookingStepConfirm":
    "أكّد التسليم عند اكتمال العمل، أو افتح نزاعًا إذا كان هناك خطأ.",
  "service.profile.termsLink": "اقرأ الشروط",
  "service.profile.requirementsTitle": "ما يجب تجهيزه",
  "service.profile.formatLabel": "طريقة التقديم",
  "service.profile.specialisationLabel": "التخصص",
  "service.profile.providerView": "عرض ملف مقدّم الخدمة",
  "service.profile.reviewsTitle": "التقييمات",
  "service.profile.loadErrorBody":
    "تعذّر تحميل هذه الخدمة الآن. تحقّق من اتصالك وحاول مرة أخرى.",
  "service.profile.browseServices": "تصفّح الخدمات",

  /* ---------- لوحة الحجز ---------- */
  "service.booking.perSchedule": "حسب الجدول",
  "service.booking.selectedVariant": "الخيار المحدد",
  "service.booking.ratingAria": "التقييم: {rating} من 5",
  "service.booking.ratingNone": "التقييم: لا توجد تقييمات بعد",
  "service.booking.chooseSchedule": "اختر الجدول",
  "service.booking.choosePackage": "اختر الباقة",
  "service.booking.schedulesAria": "الجداول المتاحة",
  "service.booking.packagesAria": "الباقات المتاحة",
  "service.booking.optionFallback": "خيار",
  "service.booking.optionAria": "{label}، {price}",
  "service.booking.optionAriaPurchased": "{label}، {price}، تم شراؤه بالفعل",
  "service.booking.purchased": "تم الشراء",
  "service.booking.noOptions": "لا توجد خيارات حجز لهذه الخدمة بعد.",
  "service.booking.viewTimeline": "عرض الجدول الزمني",
  "service.booking.viewOrders": "عرض طلباتي",
  "service.booking.preparing": "جارٍ تجهيز الدفع…",
  "service.booking.bookNow": "احجز الآن",
  "service.booking.signIn": "سجّل الدخول لحجز هذه الخدمة.",
  "service.booking.signInKeep": "سجّل الدخول للحجز. سنحتفظ باختيارك.",
  "service.booking.contactProvider": "تواصل مع مزوّد الخدمة",
  "service.booking.viewProviderProfile": "عرض ملف مزوّد الخدمة",
  "service.booking.ownOption": "تملك هذا الخيار بالفعل",
  "service.booking.ownedThis": "أنت تملك هذا الخيار",
  "service.booking.ownAnother": "تملك خيارًا آخر من هذه الخدمة",
  "service.booking.providedBy": "مقدّمة من",
  "service.booking.viewOrder": "عرض الطلب",
  "service.booking.openTimeline": "افتح الجدول الزمني",
  "service.booking.selectedOptionAria": "الخيار المحدد: {label}، {price}",
  "service.booking.changeOption": "تغيير",
  "service.booking.optionSheetTitle": "اختر خيارًا",
  "service.booking.optionSheetClose": "إغلاق الخيارات",
  "service.booking.optionsDialogAria": "اختر خيار الحجز",
  "service.booking.panelAria": "الحجز",
  "service.booking.checkingAccess": "جارٍ التحقق من وصولك…",
  "service.booking.accessCheckError":
    "تعذّر التحقق من طلباتك الحالية. حاول مرة أخرى لمعرفة ما إذا كنت تملك هذا الخيار.",
  "service.booking.deliveryLabel": "مدة التسليم",
  "service.booking.orderStatus.pending_acceptance":
    "بانتظار موافقة مقدّم الخدمة",
  "service.booking.orderStatus.active": "قيد التنفيذ",
  "service.booking.orderStatus.pending_completion": "بانتظار تأكيدك",
  "service.booking.orderStatus.completed": "مكتمل",
  "service.booking.orderStatus.cancelled": "ملغى",
  "service.booking.orderStatus.refunded": "مسترد",
  "service.booking.orderStatus.dispute_open": "نزاع قيد المراجعة",
  "service.booking.orderStatus.dispute_in_review": "نزاع قيد المراجعة",
  "service.booking.orderNextStep.pending_acceptance":
    "لدى مقدّم الخدمة 3 أيام لقبول الطلب أو رفضه.",
  "service.booking.orderNextStep.active": "مستحق في {date}",
  "service.booking.orderNextStep.activeNoDue": "طلبك قيد التنفيذ.",
  "service.booking.orderNextStep.pending_completion":
    "أكّد التسليم أو افتح نزاعًا من صفحة طلبك.",
  "service.booking.orderNextStep.completed":
    "اعرض الطلب والفاتورة في لوحة التحكم.",
  "service.booking.orderNextStep.cancelled":
    "اعرض الطلب للاطلاع على التفاصيل.",
  "service.booking.orderNextStep.refunded":
    "اعرض الطلب للاطلاع على التفاصيل.",
  "service.booking.orderNextStep.dispute_open":
    "اعرض الطلب لمتابعة النزاع.",
  "service.booking.orderNextStep.dispute_in_review":
    "اعرض الطلب لمتابعة النزاع.",
  "service.booking.orderNextStep.dispute_resolved":
    "اعرض الطلب لمعرفة نتيجة النزاع.",

  /* ---------- التقييمات ---------- */
  "service.review.countOne": "تقييم واحد",
  "service.review.countMany": "{count} تقييم",
  "service.review.ratingAria": "متوسط التقييم: {rating} من 5",
  "service.review.ratingNone": "متوسط التقييم: لا توجد تقييمات بعد",
  "service.review.updating": "جارٍ تحديث التقييمات…",
  "service.review.updated": "تم تحديث تقييمك.",
  "service.review.published": "شكرًا لك! تم نشر تقييمك.",
  "service.review.saveError": "تعذّر حفظ تقييمك. يرجى المحاولة مرة أخرى.",
  "service.review.validationEmpty": "يرجى كتابة بضع كلمات عن تجربتك.",
  "service.review.validationLong":
    "تقييمك طويل جدًا. يرجى إبقاؤه دون {max} حرفًا.",
  "service.review.dismissAria": "إغلاق تأكيد التقييم",
  "service.review.updateFeedback": "حدّث ملاحظاتك",
  "service.review.shareThoughts": "شارك أفكارك",
  "service.review.alreadyReviewed":
    "لقد قيّمت هذه الخدمة بالفعل. هل تريد تغيير شيء؟",
  "service.review.helpCommunity": "ساعد المجتمع بمشاركة تجربتك.",
  "service.review.edit": "تعديل التقييم",
  "service.review.leave": "اكتب تقييمًا",
  "service.review.none": "لا توجد تقييمات بعد. كن أول من يشارك تجربته.",
  "service.review.showAll": "عرض كل التقييمات",
  "service.review.dialogDescription":
    "قيّم هذه الخدمة من نجمة إلى خمس نجوم واكتب تقييمًا قصيرًا.",
  "service.review.ratingLabel": "التقييم",
  "service.review.rateAria": "قيّم بـ {star} من 5",
  "service.review.experienceLabel": "تجربتك",
  "service.review.placeholder": "ما رأيك في الخدمة؟",
  "service.review.requiredHint": "مطلوب. شارك ما لفت انتباهك.",
  "service.review.saving": "جارٍ الحفظ…",
  "service.review.update": "تحديث التقييم",
  "service.review.submit": "إرسال التقييم",
  "service.review.closeAria": "إغلاق نافذة التقييم",
  "service.review.verifiedCustomer": "عميل موثّق",
  "service.review.noComment": "لا يوجد تعليق مكتوب.",
  "service.review.ratedAria": "تم التقييم بـ {rating} من 5",
  "service.review.panelAria": "كل التقييمات",
  "service.review.panelTitle": "كل التقييمات",
  "service.review.loading": "جارٍ تحميل التقييمات…",
  "service.review.panelCountOne": "تجربة موثّقة واحدة",
  "service.review.panelCountMany": "{count} تجربة موثّقة",
  "service.review.panelCloseAria": "إغلاق لوحة التقييمات",
  "service.review.panelEmpty": "لا توجد تقييمات بعد.",
  "service.review.loadError": "تعذّر تحميل التقييمات. يرجى المحاولة مرة أخرى.",
  "service.review.listUnavailable": "تعذّر عرض التقييمات الآن. حاول مرة أخرى.",
  "service.review.reviewsAria": "التقييمات",

  /* ---------- صفحة الخدمة (عرض مزوّد الخدمة/المشرف) ---------- */
  "service.sp.loading": "جارٍ جلب التفاصيل…",
  "service.sp.notFound": "لم يتم العثور على الخدمة.",
  "service.sp.verified": "الهوية موثّقة",
  "service.sp.reviewsCount": "({count} تقييم)",
  "service.sp.views": "{count} مشاهدة حديثة",
  "service.sp.by": "خدمة مقدّمة من",
  "service.sp.authorizedProvider": "مزوّد خدمة معتمد",
  "service.sp.typeLine": "{type} · {category}",
  "service.sp.typeOneTime": "خدمة لمرة واحدة",
  "service.sp.typeTimeline": "خدمة مستمرة",
  "service.sp.secureTitle": "عملية آمنة",
  "service.sp.secureBody": "معالجة مشفّرة لمستنداتك.",
  "service.sp.onlineTitle": "100% عبر الإنترنت",
  "service.sp.onlineBody": "تُدار رقميًا للوصول من أي مكان.",
  "service.sp.about": "حول هذه الخدمة",
  "service.sp.noDescription": "لم يُقدَّم وصف.",
  "service.sp.priceConfigs": "إعدادات الأسعار",
  "service.sp.fixedVariants": "خيارات ثابتة",
  "service.sp.timelineBased": "قائم على الجدول الزمني",
  "service.sp.noOptions": "لم تُعدّ خيارات الحجز بعد.",

  /* ---------- عرض المشرف/مزوّد الخدمة للقراءة فقط ---------- */
  "service.adminProfile.internalError": "خطأ داخلي في الخادم.",
  "service.adminProfile.console": "لوحة المشرف",
  "service.adminProfile.serviceFallback": "خدمة",
  "service.adminProfile.reviewing": "قيد المراجعة: {category}",
  "service.adminProfile.auditMode": "وضع التدقيق",
  "service.adminProfile.description": "تفاصيل الوصف",
  "service.adminProfile.metrics": "مقاييس الخدمة",
  "service.adminProfile.views": "مشاهدات المنصة",
  "service.adminProfile.avgRating": "متوسط التقييم",
  "service.adminProfile.totalReviews": "إجمالي التقييمات",
  "service.adminProfile.archived": "مؤرشف",
  "service.adminProfile.publicProfile": "ملف الخدمة العام",
  "service.adminProfile.reviewTitle": "قرار المراجعة",
  "service.adminProfile.pendingHint":
    "هذه الخدمة بانتظار قرار. يؤدي اعتمادها إلى نشرها للعملاء.",

  /* ---------- معالج إنشاء الخدمة ---------- */
  "service.create.updateRequired": "يلزم التحديث",
  "service.create.rejectionReason": "سبب الرفض: {reason}",
  "service.create.modifying": "تعديل خدمة قائمة",
  "service.create.creating": "إنشاء خدمة جديدة",
  "service.create.progress": "التقدم: الخطوة {current} / 3",
  "service.create.livePreview": "معاينة مباشرة",
  "service.create.previewBadge": "معاينة",
  "service.create.progressLabel": "تقدم إنشاء الخدمة",
  "service.create.stepBasics.eyebrow": "الأساسيات",
  "service.create.pricing.eyebrow": "التسعير",
  "service.create.pricing.commissionTitle": "عمولة Germany Assist: {percent}%",
  "service.create.pricing.commissionHint":
    "تحتفظ Germany Assist بنسبة {percent}% من كل طلب، ويُدفع لك المتبقي {netPercent}%.",
  "service.create.pricing.netReceipt":
    "ستحصل على {net} بعد رسوم المنصة البالغة {percent}%.",
  "service.create.review.commissionRow": "عمولة المنصة",
  "service.create.review.commissionValue": "{percent}% — تستلم {netPercent}%",
  "service.create.review.commissionValueWithNet":
    "{percent}% — تستلم {net} من عملية بيع بقيمة {gross}",
  "service.create.media.eyebrow": "الوسائط",
  "service.create.review.eyebrow": "النشر",
  "service.create.success.eyebrow": "مكتمل",
  "service.create.steps.basics": "الأساسيات",
  "service.create.steps.pricing": "التسعير",
  "service.create.steps.media": "الوسائط",
  "service.create.steps.status": "الحالة",
  "service.create.steps.type": "نوع الإدراج",
  "service.create.steps.details": "التفاصيل",
  "service.create.steps.review": "المراجعة",
  "service.create.selectOption": "اختر خيارًا",
  "service.create.noOptions": "لا توجد خيارات متاحة",
  "service.create.stepBasics.title": "المعلومات الأساسية",
  "service.create.stepBasics.subtitle":
    "حدّد الهوية الأساسية لخدمتك ومتطلباتها.",
  "service.create.stepBasics.serviceTitle": "عنوان الخدمة",
  "service.create.stepBasics.titlePlaceholder":
    "مثال: استشارات تأشيرة احترافية",
  "service.create.stepBasics.subcategory": "الفئة الفرعية",
  "service.create.stepBasics.categoryVerificationHint":
    "تتاح فقط الفئات المعتمدة في مركز التحقق. تحقّق من فئة أخرى لتقديم خدمات فيها.",
  "service.create.stepBasics.categoryVerificationLoading":
    "جارٍ التحقق من فئاتك المعتمدة…",
  "service.create.stepBasics.categoryVerificationError":
    "تعذّر تحميل فئاتك المعتمدة. حدّث الصفحة ثم حاول مرة أخرى.",
  "service.create.stepBasics.categoryVerificationEmpty":
    "ليس لديك فئات معتمدة بعد. قدّم طلب تحقق لفئة في مركز التحقق قبل إنشاء خدمة.",
  "service.create.stepBasics.categoryVerificationAction": "فتح مركز التحقق",
  "service.create.stepBasics.description": "وصف الخدمة",
  "service.create.stepBasics.descriptionPlaceholder": "صف ما تقدمه بالتفصيل…",
  "service.create.stepBasics.requirements": "متطلبات العميل",
  "service.create.stepBasics.requirementsHint":
    "ما الذي يجب أن يقدّمه الشخص للحصول على خدمتك؟",
  "service.create.stepBasics.requirementPlaceholder":
    "مثال: نسخة ممسوحة من جواز السفر",
  "service.create.stepBasics.addRequirement": "إضافة متطلب",
  "service.create.stepBasics.removeRequirement": "إزالة المتطلب",
  "service.create.stepBasics.next": "التالي: التسعير",
  "service.create.pricing.title": "التسعير والهيكل",
  "service.create.pricing.subtitle": "حدّد طريقة تقديم هذه الخدمة وسعتك.",
  "service.create.pricing.oneTime": "لمرة واحدة",
  "service.create.pricing.oneTimeHint": "مستويات ثابتة وتسليم",
  "service.create.pricing.timeline": "الجدول الزمني",
  "service.create.pricing.timelineHint": "مواعيد وسعة",
  "service.create.pricing.variants": "خيارات الخدمة",
  "service.create.pricing.variantName": "اسم الخيار (مثال: الباقة الأساسية)",
  "service.create.pricing.deliveryTime":
    "مدة التسليم بالأيام (مثال: 3) اترك صفرًا إذا كانت مدة التسليم غير معروفة",
  "service.create.pricing.price": "السعر",
  "service.create.pricing.removeItem": "إزالة العنصر",
  "service.create.pricing.timelines": "الجداول الزمنية للخدمة",
  "service.create.pricing.batchLabel": "اسم الدفعة (مثال: دفعة الشتاء)",
  "service.create.pricing.maxPeople": "الحد الأقصى",
  "service.create.pricing.start": "البداية",
  "service.create.pricing.end": "النهاية",
  "service.create.pricing.deadline": "الموعد النهائي",
  "service.create.pricing.addVariant": "إضافة خيار",
  "service.create.pricing.addTimeline": "إضافة جدول زمني",
  "service.create.pricing.courseTotal":
    "{sessions} في جميع الدفعات · {hours} ساعة إجمالًا",
  "service.create.pricing.datesFromCalendar":
    "يتحدّث تاريخا البدء والانتهاء ليطابقا أول يوم وآخر يوم مجدول.",
  "service.create.pricing.next": "التالي: الوسائط",
  "service.create.media.title": "الصور تهم",
  "service.create.media.subtitle": "ارفع صورة غلاف ومعرض أعمالك.",
  "service.create.media.mainPhoto": "الصورة الرئيسية",
  "service.create.media.profileAlt": "الصورة الشخصية",
  "service.create.media.galleryAlt": "صورة المعرض",
  "service.create.media.uploadCover": "رفع صورة الغلاف",
  "service.create.media.removeImage": "إزالة الصورة",
  "service.create.media.galleryOptional": "المعرض (اختياري)",
  "service.create.media.next": "التالي: الحالة والمراجعة",
  "service.create.review.title": "جاهز للانطلاق؟",
  "service.create.review.subtitle": "اختر كيف تريد المتابعة بإدراج خدمتك.",
  "service.create.review.saveDraft": "حفظ كمسودة",
  "service.create.review.saveDraftHint":
    "احفظ تقدمك بشكل خاص. يمكنك إكمالها ونشرها متى شئت.",
  "service.create.review.requestReview": "طلب المراجعة",
  "service.create.review.requestReviewHint":
    "أرسل خدمتك إلى فريقنا. بعد الموافقة ستكون متاحة للحجز من العملاء.",
  "service.create.review.timingHint":
    "تستغرق المراجعة عادةً 24–48 ساعة. ستصلك رسالة بريد إلكتروني عندما تصبح الخدمة متاحة.",
  "service.create.review.updateStatus": "تحديث الحالة",
  "service.create.review.confirm": "تأكيد وإنهاء",
  "service.create.success.changesSaved": "تم حفظ التغييرات",
  "service.create.success.changesSavedHint": "تم تحديث خدمتك بنجاح.",
  "service.create.success.draft": "تم الحفظ كمسودة",
  "service.create.success.draftHint":
    "تقدمك محفوظ. ستجد هذه الخدمة في مسوداتك متى أردت إكمالها.",
  "service.create.success.review": "قيد المراجعة",
  "service.create.success.reviewHint":
    "استلمنا طلبك! سيراجع فريقنا خدمتك. سيتم إشعارك بعد الموافقة عليها.",
  "service.create.success.allSet": "كل شيء جاهز!",
  "service.create.success.allSetHint": "خدمتك متاحة الآن ويمكن حجزها.",
  "service.create.success.preview": "فتح مساحة عمل الخدمة",
  "service.create.success.dashboard": "الذهاب إلى لوحة التحكم",

  /* ---------- Add listing flow ---------- */
  "service.create.type.eyebrow": "نوع الإدراج",
  "service.create.type.title": "ما الذي تريد إدراجه؟",
  "service.create.type.subtitle":
    "اختر شكل عرضك. الخدمات تبيع باقات بمدة تسليم، والدورات تبيع دفعات مجدولة بمقاعد محدودة.",
  "service.create.type.service": "خدمة",
  "service.create.type.serviceHint":
    "لمرة واحدة أو متكررة، تُقدَّم لعميل واحد في كل مرة.",
  "service.create.type.course": "دورة",
  "service.create.type.courseHint":
    "برنامج متعدد الجلسات بأيام تدريس وأوقات جلسات وموعد تسجيل نهائي وحد أقصى للمشاركين.",
  "service.create.type.locked":
    "لا يمكن تغيير نوع الإدراج بعد وجود طلب على الخدمة.",
  "service.create.type.next": "متابعة",

  "service.create.delivery.online": "عبر الإنترنت",
  "service.create.delivery.inPerson": "حضوريًا",
  "service.create.delivery.hybrid": "مختلط",

  "service.create.details.eyebrow": "التفاصيل",
  "service.create.details.serviceTitle": "معلومات الخدمة",
  "service.create.details.courseTitle": "معلومات الدورة",
  "service.create.details.subtitle":
    "كل ما يحتاجه العملاء لتقييم العرض قبل الحجز.",
  "service.create.details.fixErrors":
    "يرجى تصحيح الحقول المميّزة قبل المتابعة.",
  "service.create.details.coverSection": "صورة الغلاف",
  "service.create.details.cover": "الصورة المصغّرة",
  "service.create.details.coverAlt": "صورة غلاف الإدراج",
  "service.create.details.coverBadge": "الغلاف",
  "service.create.details.coverHint": "JPG أو PNG · يُفضّل 4:3",
  "service.create.details.coverRequired": "صورة الغلاف مطلوبة.",
  "service.create.details.uploadCover": "رفع صورة الغلاف",
  "service.create.details.gallery": "المعرض (اختياري)",
  "service.create.details.galleryHint":
    "استخدم «اعرض أولًا» على أي صورة أو فيديو ليكون أول ما يراه العملاء.",
  "service.create.details.galleryAlt": "صورة المعرض",
  "service.create.details.images": "صور",
  "service.create.details.videos": "فيديو",
  "service.create.details.addMedia": "إضافة صور أو فيديو",
  "service.create.details.removeImage": "إزالة الصورة",
  "service.create.details.showFirst": "اعرض أولًا",
  "service.create.details.identitySection":
    "العنوان والفئة وطريقة التقديم",
  "service.create.details.titleLabel": "العنوان",
  "service.create.details.titlePlaceholder": "مثال: دورة ألمانية A1 للمبتدئين",
  "service.create.details.titleRequired": "العنوان مطلوب.",
  "service.create.details.titleTooLong":
    "يجب ألا يتجاوز العنوان {max} حرفًا.",
  "service.create.details.categoryRequired": "يرجى اختيار فئة.",
  "service.create.details.subcategoryRequired": "يرجى اختيار فئة فرعية.",
  "service.create.details.deliveryMode": "طريقة التقديم",
  "service.create.details.deliveryRequired":
    "يرجى اختيار طريقة تقديم هذا العرض.",
  "service.create.details.packagesSection": "الباقات والأسعار",
  "service.create.details.packagesHint":
    "أضف باقة واحدة على الأقل. السعر هو ما يدفعه العميل؛ والمدة هي عدد الأيام التي تحتاجها بعد الحجز.",
  "service.create.details.cohortsSection": "الدفعة والجدول",
  "service.create.details.cohortsHint":
    "أضف الدفعة الأولى ثم اختر أيام التدريس في التقويم. يمكنك إضافة دفعات أخرى بعد اعتماد العرض.",
  "service.create.details.variantName": "اسم الخيار",
  "service.create.details.variantNameRequired": "اسم الباقة مطلوب.",
  "service.create.details.variantNameLength":
    "يجب أن يتكون اسم الباقة من 3 إلى 100 حرف.",
  "service.create.details.variantNameUnique":
    "يجب أن تكون أسماء الباقات فريدة ضمن الخدمة.",
  "service.create.details.cohortName": "اسم الجدول الزمني",
  "service.create.details.price": "السعر (€)",
  "service.create.details.deadline": "مدة التسليم (أيام)",
  "service.create.details.deadlinePlaceholder": "مثال: 3",
  "service.create.details.maxParticipants": "الحد الأقصى للمشاركين",
  "service.create.details.registrationDeadline": "آخر موعد للتسجيل",
  "service.create.details.registrationDeadlineHint":
    "يُضبط تلقائيًا قبل يوم واحد من تاريخ البدء. يمكنك تغييره، لكن يجب أن يكون قبل بدء الدورة.",
  "service.create.details.packageRequired": "أضف باقة واحدة على الأقل.",
  "service.create.details.packageInvalid":
    "كل باقة تحتاج إلى اسم وسعر أكبر من صفر ومدة تسليم.",
  "service.create.details.cohortRequired": "أضف دفعة واحدة على الأقل.",
  "service.create.details.cohortInvalid":
    "كل دفعة تحتاج إلى اسم وسعر وحد للمقاعد وتواريخ صحيحة (موعد التسجيل قبل البدء والنهاية بعد البداية) وأوقات جلسات كاملة.",
  "service.create.details.descriptionSection": "الوصف والمتطلبات",
  "service.create.details.descriptionTooShort":
    "يجب ألا يقل الوصف عن {min} حرفًا.",
  "service.create.details.descriptionTooLong":
    "يجب ألا يزيد الوصف عن {max} حرفًا.",
  "service.create.details.minChars": "الحد الأدنى {min}",
  "service.create.details.requirementsLabel":
    "ملفات / مستندات مطلوبة من العميل",
  "service.create.details.optional": "اختياري",
  "service.create.details.next": "المتابعة إلى المراجعة",

  "service.create.review.summaryTitle": "راجع عرضك",
  "service.create.review.summarySubtitle":
    "تحقق من التفاصيل أدناه. يمكنك الرجوع لتعديل أي شيء قبل النشر.",
  "service.create.review.typeRow": "النوع",
  "service.create.review.titleRow": "العنوان",
  "service.create.review.categoryRow": "الفئة",
  "service.create.review.priceRow": "السعر",
  "service.create.review.perService": "/ خدمة",
  "service.create.review.perCourse": "/ دورة",
  "service.create.review.modeRow": "طريقة التقديم",
  "service.create.review.deadlineRow": "مدة التسليم",
  "service.create.review.deadlineValue": "{days} أيام بعد الحجز",
  "service.create.review.scheduleRow": "الدفعة الأولى",
  "service.create.review.seats": "{count} مقعدًا",
  "service.create.review.thumbnailRow": "الصورة المصغّرة",
  "service.create.review.none": "غير محدد",
  "service.create.review.saveChanges": "حفظ التغييرات",
  "service.create.review.submitting": "جارٍ الإرسال…",
  "service.create.review.publish": "طلب النشر",

  /* ---------- الجدول الزمني ---------- */
  "service.timeline.attachment": "مرفق",
  "service.timeline.important": "مهم",
  "service.timeline.update": "تحديث {number}",
  "service.timeline.commentOne": "{count} تعليق",
  "service.timeline.commentMany": "{count} تعليقات",
  "service.timeline.discussion": "النقاش",
  "service.timeline.empty": "لا توجد رسائل بعد",
  "service.timeline.placeholder": "اكتب رسالة…",
  "service.timeline.you": "أنت",
  "service.timeline.send": "إرسال رسالة",
  "service.timeline.providerBadge": "مزوّد الخدمة",
  "service.timeline.loading": "جارٍ تحميل الجدول الزمني…",
  "service.timeline.loadingComments": "جارٍ تحميل التعليقات…",
  "service.timeline.noComments": "لا توجد تعليقات بعد. ابدأ المحادثة.",
  "service.timeline.reply": "رد",
  "service.timeline.replyingTo": "الرد على {name}",
  "service.timeline.cancelReply": "إلغاء الرد",
  "service.timeline.replyPlaceholder": "اكتب ردًا…",
  "service.timeline.commentPlaceholder": "اكتب تعليقًا…",
  "service.timeline.pinned": "مثبّت",
  "service.timeline.emptyFeed": "لا توجد تحديثات بعد",
  "service.timeline.emptyFeedHint":
    "ستظهر تحديثات مزوّد الخدمة هنا.",

  /* ---------- المسارات التفاعلية: الواجهة ---------- */
  "service.paths.picker.profession": "مهنتك",
  "service.paths.picker.country": "جنسيتك",
  "service.paths.picker.goal": "هدفك",
  "service.paths.picker.goalOption": "{goal} — {description}",
  "service.paths.spotlight.badge": "جديد: خطط انتقال تفاعلية",
  "service.paths.spotlight.title": "انتقالك ليس نمطيًا، فلا تكن خطتك كذلك.",
  "service.paths.spotlight.body":
    "اختر مهنتك وجنسيتك. احصل على خطة انتقال إلى ألمانيا خطوة بخطوة مع نقاط الخبرة والشارات وقوائم المستندات ورابط إلى المصدر الرسمي لكل خطوة.",
  "service.paths.spotlight.meta":
    "{count} خطوات · {xp} XP · تُحفظ في الحساب أو على الجهاز",
  "service.paths.spotlight.cta": "معاينة خطتي",
  "service.paths.spotlight.sample": "خطة تجريبية",
  "service.paths.spotlight.more": "+{count} أخرى",
  "service.paths.page.eyebrow": "خطط الانتقال",
  "service.paths.page.title":
    "خطة انتقال مبنية على مهنتك وجواز سفرك وهدفك.",
  "service.paths.page.body":
    "كل خطة قائمة تحقق وليست وعدًا. يربط كل خطوة بمصدر رسمي، ويعرض المستندات المطلوبة، ويتابع تقدمك — مع نقاط الخبرة والمستويات والشارات مقابل خطوات حقيقية.",
  "service.paths.page.stepCount": "{count} خطوات",
  "service.paths.page.totalXp": "{xp} نقاط خبرة إجمالًا",
  "service.paths.page.reviewed": "آخر مراجعة {date}",
  "service.paths.page.phaseCount": "{count} خطوات",
  "service.paths.page.disclaimerTitle": "قبل أن تدفع",
  "service.paths.page.notFoundTitle": "هذه الخطة غير متاحة",
  "service.paths.page.notFoundBody":
    "تحقق من المهنة والجنسية والهدف، أو أنشئ خطة جديدة من صفحة الخطط.",
  "service.paths.page.browse": "تصفح الخطط",
  "service.paths.page.allPaths": "كل خطط الانتقال",
  "service.paths.examples.title": "ابدأ من سيناريو حقيقي",
  "service.paths.examples.body":
    "توضح هذه الأمثلة كيف تختلف الخطة حسب المهنة وجواز السفر والهدف.",
  "service.paths.examples.cta": "افتح هذه الخطة",
  "service.paths.badges.title": "شارات يمكنك الحصول عليها",
  "service.paths.badges.body":
    "تُحتسب الشارات من خطواتك المكتملة. لا تقارنك بأحد ولا تفتح ميزة لم تُنجزها بنفسك.",
  "service.paths.progress.eyebrow": "تقدمك",
  "service.paths.progress.xp": "{xp} / {total} XP",
  "service.paths.progress.streak": "{count} يوم متتالي",
  "service.paths.progress.startStreak": "ابدأ سلسلة",
  "service.paths.progress.resetConfirm": "إعادة تعيين التقدم",
  "service.paths.progress.keep": "الاحتفاظ به",
  "service.paths.progress.reset": "إعادة تعيين",
  "service.paths.progress.aria": "تقدم الخطة: {percent}% مكتمل",
  "service.paths.progress.completed": "{completed} من {total} خطوة مكتملة",
  "service.paths.progress.toNext": "{xp} XP حتى {level}",
  "service.paths.progress.topLevel": "وصلت إلى أعلى مستوى",
  "service.paths.progress.badges": "الشارات",
  "service.paths.progress.earned": "تم الحصول عليها",
  "service.paths.progress.notEarned": "لم يتم الحصول عليها بعد",
  "service.paths.step.sourceFallback": "المصدر الرسمي",
  "service.paths.step.markComplete": "تعليم {title} كمكتملة",
  "service.paths.step.markIncomplete": "تعليم {title} كغير مكتملة",
  "service.paths.step.documentsOne": "{count} مستند",
  "service.paths.step.documentsMany": "{count} مستند",
  "service.paths.step.done": "تم",
  "service.paths.step.documentsTitle": "المستندات المطلوب تحضيرها",
  "service.paths.step.findHelp": "اطلب المساعدة في هذه الخطوة",

  /* ---------- المسارات التفاعلية: المستويات والشارات ---------- */
  "service.paths.level.newcomer": "وافد جديد",
  "service.paths.level.explorer": "مستكشف",
  "service.paths.level.navigator": "ملاّح",
  "service.paths.level.settler": "مستقر",
  "service.paths.level.local": "محلي",
  "service.paths.badge.first-move.label": "الخطوة الأولى",
  "service.paths.badge.first-move.description": "أكمل خطوتك الأولى.",
  "service.paths.badge.documents-ready.label": "المستندات جاهزة",
  "service.paths.badge.documents-ready.description":
    "أكمل كل خطوة تحتاج إلى مستندات.",
  "service.paths.badge.application-in.label": "تم تقديم الطلب",
  "service.paths.badge.application-in.description":
    "أكمل خطوة تقديم طلب التأشيرة.",
  "service.paths.badge.landed.label": "وصلت",
  "service.paths.badge.landed.description":
    "استعد للوصول وأكمل تسجيل عنوانك (Anmeldung).",
  "service.paths.badge.settled.label": "مستقر",
  "service.paths.badge.settled.description": "أكمل كل خطوة في الخطة.",

  /* ---------- المسارات التفاعلية: الهيكل العام ---------- */
  "service.paths.phase.prepare": "قبل التقديم",
  "service.paths.phase.apply": "التقديم",
  "service.paths.phase.arrive": "الوصول",
  "service.paths.phase.settle": "الاستقرار",
  "service.paths.disclaimer":
    "هذه الخطة أداة تخطيط وليست استشارة قانونية. القرار النهائي للسلطة المختصة أو الجامعة أو صاحب العمل أو البعثة الألمانية. تحقق من المصدر الرسمي لكل خطوة قبل الدفع مقابل أي شيء.",
  "service.paths.title": "{profession} من {country}",
  "service.paths.summary":
    "{summary} صُممت هذه الخطة لمن يبدأ من {country} بهدف: {goal}.",

  /* ---------- المسارات التفاعلية: المهن ---------- */
  "service.paths.profession.software-engineer.label":
    "مهندس برمجيات / أخصائي تقنية معلومات",
  "service.paths.profession.software-engineer.shortLabel":
    "أخصائي تقنية معلومات",
  "service.paths.profession.software-engineer.group":
    "تقنية المعلومات والهندسة",
  "service.paths.profession.software-engineer.summary":
    "طوّر البرمجيات أو البيانات أو البنية التحتية لدى صاحب عمل ألماني. كثير من الفرق تعمل بالإنجليزية، لكن الأدوار التي تتعامل مع العملاء والقطاع العام غالبًا ما تتطلب الألمانية.",
  "service.paths.profession.software-engineer.recognitionBody":
    "عادةً ما تحتاج الشهادة الجامعية إلى بيان مقارنة من ZAB لملف التأشيرة. وقد يتمكن أخصائيو تقنية المعلومات دون شهادة رسمية من التأهل عبر خبرة مهنية مماثلة بموجب قواعد البطاقة الزرقاء — تأكد من المسار الحالي لدى البعثة الألمانية قبل التقديم.",
  "service.paths.profession.software-engineer.languageNote":
    "تعمل كثير من فرق تقنية المعلومات بالإنجليزية؛ وتساعد الألمانية في الأدوار التي تتعامل مع العملاء وفي الحياة اليومية.",
  "service.paths.profession.software-engineer.document.0":
    "شهادة التخرج وكشوف الدرجات، أو إثبات خبرة مماثلة في تقنية المعلومات",
  "service.paths.profession.software-engineer.document.1":
    "سيرة ذاتية بالألمانية أو الإنجليزية",
  "service.paths.profession.software-engineer.document.2":
    "عرض عمل موقّع أو عقد توظيف",
  "service.paths.profession.software-engineer.document.3": "إثبات مستوى اللغة",
  "service.paths.profession.nurse.label": "ممرض / مختص رعاية",
  "service.paths.profession.nurse.shortLabel": "تمريض",
  "service.paths.profession.nurse.group": "الصحة والرعاية",
  "service.paths.profession.nurse.summary":
    "اعمل ممرضًا معتمدًا في المستشفيات أو دور الرعاية أو الرعاية المجتمعية. التمريض مهنة منظمة، لذا يأتي الاعتراف بالمؤهل قبل أن يفيد عرض العمل.",
  "service.paths.profession.nurse.recognitionTitle":
    "احصل على اعتماد مؤهل التمريض",
  "service.paths.profession.nurse.recognitionBody":
    "التمريض مهنة منظمة في ألمانيا. تقدّم بطلب الاعتراف كممرض/ممرضة مؤهلة لدى السلطة المختصة في الولاية. قد تطلب السلطة دورة تأهيل (Anpassungslehrgang) أو اختبار معارف (Kenntnisprüfung)، وتحدد مستوى الألمانية المطلوب — غالبًا B1 أو B2. لا تحجز دورة لغة قبل أن تؤكد السلطة المتطلب.",
  "service.paths.profession.nurse.languageNote":
    "تحدد سلطة الاعتراف مستوى الألمانية، غالبًا B1 أو B2. اطلب القرار كتابيًا قبل أن تدفع مقابل دورة.",
  "service.paths.profession.nurse.document.0": "مؤهل التمريض وكشوف الدرجات",
  "service.paths.profession.nurse.document.1":
    "المنهج وإثبات ساعات التدريب العملي",
  "service.paths.profession.nurse.document.2":
    "شهادة لغة ألمانية بالمستوى المطلوب",
  "service.paths.profession.nurse.document.3":
    "قرار الاعتراف أو تأكيد تقديم الطلب",
  "service.paths.profession.doctor.label": "طبيب",
  "service.paths.profession.doctor.shortLabel": "طبيب",
  "service.paths.profession.doctor.group": "الصحة والرعاية",
  "service.paths.profession.doctor.summary":
    "مارس الطب في ألمانيا. يحتاج الأطباء إلى ترخيص بمزاولة المهنة (Approbation) من السلطة المختصة في الولاية، وليس مجرد شهادة مترجمة.",
  "service.paths.profession.doctor.recognitionTitle": "تقدّم بطلب Approbation",
  "service.paths.profession.doctor.recognitionBody":
    "يحتاج الأطباء إلى ترخيص بمزاولة المهنة (Approbation) من السلطة المختصة في الولاية. توقّع فحص المستندات واختبار لغة ألمانية (متقدم غالبًا، وفي الغالب C1) وربما اختبار معارف (Kenntnisprüfung). يعتمد المسار الدقيق على مؤهلك والولاية الاتحادية؛ ابدأ من بوابة الاعتراف والسلطة الولائية قبل توقيع عقد العمل.",
  "service.paths.profession.doctor.languageNote":
    "الألمانية الطبية متطلبة. تتطلب Approbation عادةً مستوى متقدمًا، وغالبًا C1؛ وتؤكد السلطة الولائية المستوى الدقيق.",
  "service.paths.profession.doctor.document.0": "شهادة الطب وكشوف الدرجات",
  "service.paths.profession.doctor.document.1":
    "شهادات التخصص أو الدراسات العليا",
  "service.paths.profession.doctor.document.2": "شهادة اللغة الألمانية",
  "service.paths.profession.doctor.document.3":
    "طلب Approbation ومراسلات السلطة الولائية",
  "service.paths.profession.engineer.label": "مهندس (ميكانيكا، مدني، كهرباء)",
  "service.paths.profession.engineer.shortLabel": "مهندس",
  "service.paths.profession.engineer.group": "تقنية المعلومات والهندسة",
  "service.paths.profession.engineer.summary":
    "اعمل مهندسًا في التصنيع أو البناء أو الطاقة أو البنية التحتية. بعض الأنشطة الهندسية منظمة؛ ويحتاج معظمها إلى شهادة معترف بها وسيرة ذاتية تقنية قوية.",
  "service.paths.profession.engineer.recognitionBody":
    "تدعم شهادة بيان المقارنة من ZAB ملف التأشيرة لمعظم وظائف الهندسة. بعض الأنشطة — خصوصًا ذات المسؤولية عن السلامة — منظمة وتحتاج إلى اعتراف من الغرفة أو السلطة المختصة. تحقق من مسمّاك الوظيفي الدقيق في بوابة الاعتراف.",
  "service.paths.profession.engineer.languageNote":
    "تعمل فرق الهندسة غالبًا بالإنجليزية، لكن الألمانية شائعة في مواقع البناء والبنية التحتية العامة والأدوار التي تتعامل مع العملاء.",
  "service.paths.profession.engineer.document.0": "شهادة الهندسة وكشوف الدرجات",
  "service.paths.profession.engineer.document.1":
    "بيان ZAB أو قرار الاعتراف إن وُجد",
  "service.paths.profession.engineer.document.2":
    "سيرة ذاتية تقنية وقائمة مشاريع",
  "service.paths.profession.engineer.document.3": "عرض عمل موقّع أو عقد",
  "service.paths.profession.teacher.label": "مدرّس / محاضر",
  "service.paths.profession.teacher.shortLabel": "مدرّس",
  "service.paths.profession.teacher.group": "التعليم",
  "service.paths.profession.teacher.summary":
    "علّم في مدرسة أو كلية مهنية أو معهد لغات. يخضع التدريس المدرسي لتنظيم الولايات الاتحادية، وتختلف قواعد الاعتراف بين الولايات.",
  "service.paths.profession.teacher.recognitionTitle":
    "احصل على اعتماد مؤهل التدريس",
  "service.paths.profession.teacher.recognitionBody":
    "يخضع التدريس المدرسي لتنظيم الولايات الاتحادية (Land). تقدّم بطلب اعتماد التدريس (Lehramtsanerkennung) لدى سلطة التعليم في الولاية. توقّع فحص المستندات ومتطلبًا لغويًا وربما تدريبًا إضافيًا أو فترة تجريبية. قد يختلف مسار معهد اللغات أو تعليم الكبار — تحقق من المسمّى الوظيفي الدقيق مع صاحب العمل.",
  "service.paths.profession.teacher.languageNote":
    "يتطلب التدريس عادةً مستوى متقدمًا في الألمانية، وغالبًا C1 أو C2، تحدده سلطة التعليم أو صاحب العمل.",
  "service.paths.profession.teacher.document.0": "شهادة التدريس وكشوف الدرجات",
  "service.paths.profession.teacher.document.1": "إثبات الخبرة في التدريس",
  "service.paths.profession.teacher.document.2": "شهادة اللغة الألمانية",
  "service.paths.profession.teacher.document.3":
    "مراسلات الاعتراف مع السلطة الولائية",
  "service.paths.profession.accountant.label": "محاسب / مختص مالية",
  "service.paths.profession.accountant.shortLabel": "محاسبة",
  "service.paths.profession.accountant.group": "الأعمال والمالية",
  "service.paths.profession.accountant.summary":
    "اعمل في المحاسبة أو الرقابة المالية أو الرواتب أو التحليل المالي. قواعد الضرائب والرواتب الألمانية محلية، لذا تهم اللغة والمعرفة المحلية أكثر من ترخيص منظم.",
  "service.paths.profession.accountant.recognitionBody":
    "معظم وظائف المحاسبة والمالية غير منظمة. ومع ذلك قد يساعد بيان المقارنة من ZAB ملف التأشيرة وأصحاب العمل على فهم شهادتك. عادةً ما يُتعلَّم القانون الضريبي الألماني وممارسة الرواتب في العمل أو عبر مؤهل محلي.",
  "service.paths.profession.accountant.languageNote":
    "تتطلب أدوار المالية التي تتعامل مع العملاء عادةً الألمانية بمستوى B2 أو أعلى؛ وقد تعمل فرق الرقابة المالية الدولية بالإنجليزية.",
  "service.paths.profession.accountant.document.0":
    "شهادة التخرج وكشوف الدرجات",
  "service.paths.profession.accountant.document.1":
    "سيرة ذاتية بخبرة في الأنظمة والتقارير",
  "service.paths.profession.accountant.document.2": "عرض عمل موقّع أو عقد",
  "service.paths.profession.accountant.document.3":
    "شهادة اللغة الألمانية إذا تطلبها الوظيفة",
  "service.paths.profession.chef.label": "طاهٍ / مختص ضيافة",
  "service.paths.profession.chef.shortLabel": "طاهٍ",
  "service.paths.profession.chef.group": "الضيافة",
  "service.paths.profession.chef.summary":
    "اعمل في المطاعم أو الفنادق أو خدمات الطعام. الضيافة ليست مهنة منظمة لمعظم الوظائف، لكن مؤهلًا مهنيًا معترفًا وأساسيات الألمانية يسهّلان التوظيف.",
  "service.paths.profession.chef.recognitionBody":
    "معظم وظائف الطهي غير منظمة. إذا تلقيت تدريبًا مهنيًا رسميًا، فقد يساعد اعتراف الغرفة المختصة (IHK/HWK) بمؤهلك ملف التأشيرة. غالبًا ما تهم الخبرة العملية ويوم التجربة أصحاب العمل أكثر.",
  "service.paths.profession.chef.languageNote":
    "الألمانية في المطبخ عملية؛ ويساعد A2–B1 في تعليمات النظافة وجداول العمل والعمل الجماعي. بعض الفنادق الدولية تعمل بالإنجليزية.",
  "service.paths.profession.chef.document.0":
    "شهادة مهنية أو إثبات الخبرة المهنية",
  "service.paths.profession.chef.document.1": "سيرة ذاتية وتوصيات",
  "service.paths.profession.chef.document.2": "عرض عمل موقّع أو عقد تدريب",
  "service.paths.profession.chef.document.3": "شهادة اللغة الألمانية إذا لزمت",
  "service.paths.profession.electrician.label": "كهربائي / مهنة حرفية",
  "service.paths.profession.electrician.shortLabel": "كهربائي",
  "service.paths.profession.electrician.group": "الحرف اليدوية",
  "service.paths.profession.electrician.summary":
    "اعمل كهربائيًا أو في مهنة حرفية ذات صلة. الأعمال الكهربائية منظمة في ألمانيا وتحتاج عادةً إلى اعتراف من غرفة الحرف (Handwerkskammer).",
  "service.paths.profession.electrician.recognitionTitle":
    "احصل على اعتراف غرفة الحرف بمهنتك",
  "service.paths.profession.electrician.recognitionBody":
    "الأعمال الكهربائية منظمة. تقدّم بطلب اعتراف غرفة الحرف المختصة (HWK) بمؤهلك. قد تطلب الغرفة إجراء تعويضي أو فترة تَكيّف أو اختبارًا مهنيًا، وتحدد مستوى الألمانية — غالبًا B1. لا تبدأ العمل بشكل مستقل قبل قرار الاعتراف.",
  "service.paths.profession.electrician.languageNote":
    "تتوقع الغرفة وصاحب العمل عادةً مستوى B1 على الأقل في الألمانية لتعليمات السلامة والتواصل مع العملاء.",
  "service.paths.profession.electrician.document.0": "شهادة مهنية وسجل التدريب",
  "service.paths.profession.electrician.document.1": "إثبات الخبرة العملية",
  "service.paths.profession.electrician.document.2": "شهادة اللغة الألمانية",
  "service.paths.profession.electrician.document.3":
    "مراسلات الاعتراف مع غرفة الحرف",
  "service.paths.profession.general.label": "مهنة أخرى / غير مدرجة",
  "service.paths.profession.general.shortLabel": "أخرى",
  "service.paths.profession.general.group": "أخرى",
  "service.paths.profession.general.summary":
    "مسار بداية لمهنة لم نغطِّها بعد. يستخدم Quick-Check الرسمي وبوابة الاعتراف ونظرة عامة على التأشيرات لتتمكن من تأكيد مسارك بنفسك.",
  "service.paths.profession.general.recognitionBody":
    "ليس لدينا بعد قاعدة خاصة بمهنتك. استخدم بوابة الاعتراف الرسمية للتحقق مما إذا كان مؤهلك منظمًا، وQuick-Check لتأكيد مسار التأشيرة. قد يساعد بيان المقارنة من ZAB رغم ذلك.",
  "service.paths.profession.general.languageNote":
    "يعتمد مستوى اللغة على مهنتك وصاحب العمل وسلطة الاعتراف. تحقق منه قبل حجز اختبار.",
  "service.paths.profession.general.document.0": "شهادات المؤهل وكشوف الدرجات",
  "service.paths.profession.general.document.1": "سيرة ذاتية",
  "service.paths.profession.general.document.2": "جواز السفر",
  "service.paths.profession.general.document.3":
    "عرض عمل أو خطاب قبول أو عقد تدريب",

  /* ---------- المسارات التفاعلية: البلدان ---------- */
  "service.paths.country.EG.label": "مصر",
  "service.paths.country.EG.labelDative": "مصر",
  "service.paths.country.EG.note":
    "مصر ليست طرفًا في اتفاقية لاهاي بشأن Apostille، لذلك تحتاج الوثائق الرسمية المصرية عادةً إلى تصديق قنصلي من السفارة الألمانية في القاهرة. الإجراء المعتاد هو تصديق مسبق من وزارة الخارجية المصرية، ثم ترجمة ألمانية من مترجم معتمد لدى السفارة (أو من مترجم محلف في ألمانيا)، ثم تصديق السفارة. تأكد من قائمة المستندات الدقيقة ومتطلبات الترجمة وطريقة حجز الموعد لدى الجهة المستلمة ومع السفارة الألمانية في القاهرة قبل دفع تكاليف الترجمة أو التوثيق.",
  "service.paths.country.SY.label": "سوريا",
  "service.paths.country.SY.labelDative": "سوريا",
  "service.paths.country.SY.note":
    "سوريا ليست طرفًا في اتفاقية لاهاي بشأن Apostille، لذلك تحتاج الوثائق العامة السورية عادةً إلى تصديق قنصلي بدلًا من Apostille. لا تصدّق السفارة الألمانية في بيروت حاليًا سوى بعض وثائق الأحوال المدنية السورية، وتشترط لذلك تصديقًا مسبقًا من وزارة الخارجية السورية وترجمة ألمانية؛ أما الشهادات الجامعية والشهادات الأخرى فلا تصدّقها هناك. تأكد من قائمة المستندات الدقيقة لدى الجهة المستلمة ومع البعثة الألمانية قبل الدفع مقابل الترجمة أو التصديق.",
  "service.paths.country.MA.label": "المغرب",
  "service.paths.country.MA.labelDative": "المغرب",
  "service.paths.country.MA.note":
    "اعترضت ألمانيا على انضمام المغرب إلى اتفاقية لاهاي بشأن Apostille، لذا لا تُغني شهادة Apostille المغربية عن التصديق القنصلي أمام السلطات الألمانية. تحتاج الوثائق المغربية عادةً إلى تصديق مسبق من السلطات المغربية ثم إلى تصديق قنصلي من السفارة الألمانية في الرباط، وبعض الشهادات البسيطة لا تُصدَّق. تحقق من قائمة الوثائق الدقيقة ومتطلبات الترجمة مع الجهة المستلمة والبعثة الألمانية.",
  "service.paths.country.TN.label": "تونس",
  "service.paths.country.TN.labelDative": "تونس",
  "service.paths.country.TN.note":
    "تونس طرف في اتفاقية لاهاي بشأن Apostille، لكن ألمانيا اعترضت على انضمامها، لذا لا تنطبق الاتفاقية بين ألمانيا وتونس. تحتاج الوثائق التونسية العامة المخصصة للاستخدام في ألمانيا عادةً إلى تصديق قنصلي من السفارة الألمانية في تونس، وغالبًا بعد تصديق مسبق من السلطات التونسية المختصة. أكّد قائمة المستندات الدقيقة وما إذا كان التصديق مطلوبًا للغرض الذي تستخدم وثائقك من أجله وما هي متطلبات الترجمة مع الجهة الألمانية التي ستستلم مستنداتك.",
  "service.paths.country.DZ.label": "الجزائر",
  "service.paths.country.DZ.labelDative": "الجزائر",
  "service.paths.country.DZ.note":
    "اعترضت ألمانيا على انضمام الجزائر إلى اتفاقية لاهاي بشأن Apostille، لذلك لا تنطبق الاتفاقية بين البلدين؛ خطط للتصديق القنصلي بدلًا من Apostille. يجب عادةً الحصول على تصديق مسبق لوثائق الأحوال المدنية الجزائرية من وزارة الخارجية الجزائرية، ثم تصديقها من السفارة الألمانية في الجزائر العاصمة كنسخ كاملة من سجلات الأحوال المدنية باللغة الفرنسية؛ ولا تصدّق السفارة الشهادات المدرسية أو الجامعية الجزائرية ولا الترجمات. تأكد من قائمة المستندات الدقيقة لدى الجهة الألمانية المستقبِلة والسفارة قبل طلب الترجمات أو دفع أي مبالغ.",
  "service.paths.country.LB.label": "لبنان",
  "service.paths.country.LB.labelDative": "لبنان",
  "service.paths.country.LB.note":
    "لبنان ليس طرفًا في اتفاقية لاهاي بشأن Apostille، لذلك تحتاج الوثائق الصادرة من لبنان عادةً إلى تصديق قنصلي من السفارة الألمانية في بيروت بدلًا من Apostille. تحتاج كثير من الوثائق غالبًا إلى تصديق مسبق من الجهة اللبنانية المختصة ومن وزارة الخارجية، كما يلزم عادةً تقديم ترجمة ألمانية. تأكد مع الجهة الألمانية التي ستستلم الوثائق أو مع السفارة من الوثائق والترجمات المطلوبة تحديدًا.",
  "service.paths.country.unknownLabel": "بلدك",
  "service.paths.country.unknownDative": "بلدك",
  "service.paths.country.default.note":
    "تحقق من جدول حالة HCCH لمعرفة ما إذا كان بلدك يصدر Apostille، أو ما إذا كانت البعثة الألمانية تحتاج إلى اعتماد قنصلي. تعتمد المتطلبات على الوثيقة والسلطة الطالبة.",

  /* ---------- المسارات التفاعلية: الأهداف ---------- */
  "service.paths.goal.work.label": "لديّ (أو أريد) عرض عمل مؤهل",
  "service.paths.goal.work.shortLabel": "عمل",
  "service.paths.goal.work.description":
    "تريد الوصول بعقد عمل والتقديم على تأشيرة عامل مؤهل أو البطاقة الزرقاء.",
  "service.paths.goal.jobseeker.label": "أريد الوصول أولًا ثم البحث عن عمل",
  "service.paths.goal.jobseeker.shortLabel": "البحث عن عمل",
  "service.paths.goal.jobseeker.description":
    "تريد استخدام Chancenkarte (بطاقة الفرص) أو مسار آخر للباحثين عن عمل للعثور على وظيفة مؤهلة في ألمانيا.",
  "service.paths.goal.study.label": "أريد الدراسة في جامعة ألمانية",
  "service.paths.goal.study.shortLabel": "الدراسة",
  "service.paths.goal.study.description":
    "تريد القبول في جامعة ألمانية وتأشيرة طالب.",
  "service.paths.goal.vocational.label": "أريد بدء تدريب مهني (Ausbildung)",
  "service.paths.goal.vocational.shortLabel": "التدريب المهني",
  "service.paths.goal.vocational.description":
    "تريد مقعد تدريب مهني مزدوجًا أو مدرسيًا والتأشيرة المناسبة.",

  /* ---------- المسارات التفاعلية: المصادر الرسمية ---------- */
  "service.paths.source.miigHome.label":
    "Make it in Germany — بوابة الحكومة الاتحادية",
  "service.paths.source.miigQuickCheck.label":
    "Make it in Germany — Quick-Check",
  "service.paths.source.miigVisaTypes.label":
    "Make it in Germany — نظرة عامة على أنواع التأشيرات",
  "service.paths.source.miigVisaApply.label":
    "Make it in Germany — كيفية التقدم بطلب تأشيرة",
  "service.paths.source.miigChancenkarte.label":
    "Make it in Germany — Chancenkarte (بطاقة الفرص)",
  "service.paths.source.miigRecognition.label":
    "Make it in Germany — الاعتراف بالمؤهلات",
  "service.paths.source.miigFirstSteps.label":
    "Make it in Germany — الخطوات الأولى في ألمانيا",
  "service.paths.source.miigJobSearch.label":
    "Make it in Germany — البحث عن عمل والتقديم",
  "service.paths.source.miigJobBoard.label":
    "Make it in Germany — لوحة الوظائف",
  "service.paths.source.miigStudy.label":
    "Make it in Germany — الدراسة في ألمانيا",
  "service.paths.source.miigAusbildung.label":
    "Make it in Germany — التدريب المهني في ألمانيا",
  "service.paths.source.anerkennungPortal.label":
    "الاعتراف في ألمانيا — بوابة الاعتراف الرسمية",
  "service.paths.source.zab.label": "ZAB — بيان مقارنة للمؤهلات الأجنبية",
  "service.paths.source.bamf.label": "BAMF — المكتب الاتحادي للهجرة واللاجئين",
  "service.paths.source.auswaertigesAmt.label":
    "وزارة الخارجية الاتحادية — البعثات الألمانية في الخارج",
  "service.paths.source.hcchApostille.label":
    "HCCH — جدول حالة اتفاقية Apostille",
  "service.paths.source.aaApostilleConvention.label":
    "وزارة الخارجية الاتحادية — اتفاقية لاهاي بشأن Apostille والاعتراضات الألمانية",
  "service.paths.source.missionEgypt.label":
    "السفارة الألمانية في القاهرة — التوثيق",
  "service.paths.source.missionSyria.label":
    "السفارة الألمانية في بيروت — توثيق الوثائق السورية",
  "service.paths.source.missionMorocco.label":
    "السفارة الألمانية في الرباط — توثيق الوثائق المغربية",
  "service.paths.source.missionTunisia.label":
    "السفارة الألمانية في تونس — توثيق الوثائق التونسية",
  "service.paths.source.missionAlgeria.label":
    "السفارة الألمانية في الجزائر العاصمة — التوثيق",
  "service.paths.source.missionLebanon.label":
    "السفارة الألمانية في بيروت — توثيق الوثائق اللبنانية",
  "service.paths.source.arbeitsagentur.label":
    "Bundesagentur für Arbeit — البحث عن عمل",
  "service.paths.source.daad.label": "DAAD — الدراسة والبحث في ألمانيا",
  "service.paths.source.hochschulkompass.label":
    "Hochschulkompass — برامج الجامعات الألمانية",
  "service.paths.source.bmg.label": "وزارة الصحة الاتحادية",
  "service.paths.source.bzst.label":
    "المكتب الضريبي المركزي الاتحادي — رقم التعريف الضريبي",

  /* ---------- المسارات التفاعلية: الحقائق المتغيرة ---------- */
  "service.paths.claim.blueCardSalary.label": "حد الراتب للبطاقة الزرقاء",
  "service.paths.claim.blueCardSalary.value": "50,700 يورو إجمالًا في السنة",
  "service.paths.claim.blueCardSalary.detail": "الحد العام لعام 2026.",
  "service.paths.claim.blueCardSalary.fallback":
    "حد الراتب العام الحالي للبطاقة الزرقاء",
  "service.paths.claim.blueCardShortageSalary.label":
    "الحد المخفض للبطاقة الزرقاء",
  "service.paths.claim.blueCardShortageSalary.value":
    "45,934.20 يورو إجمالًا في السنة",
  "service.paths.claim.blueCardShortageSalary.detail":
    "للمهن التي تعاني نقصًا وللخريجين الجدد وأخصائيي تقنية المعلومات في 2026.",
  "service.paths.claim.blueCardShortageSalary.fallback":
    "حد الراتب المخفض الحالي للبطاقة الزرقاء",
  "service.paths.claim.chancenkartePoints.label":
    "النقاط المطلوبة لـ Chancenkarte",
  "service.paths.claim.chancenkartePoints.value": "6 نقاط",
  "service.paths.claim.chancenkartePoints.detail":
    "الحد الأدنى في مسار النقاط.",
  "service.paths.claim.chancenkartePoints.fallback":
    "الحد الأدنى الحالي للنقاط",
  "service.paths.claim.chancenkarteDuration.label":
    "مدة البحث عن عمل في Chancenkarte",
  "service.paths.claim.chancenkarteDuration.value": "حتى 12 شهرًا",
  "service.paths.claim.chancenkarteDuration.detail":
    "تحقق من المدة المطبوعة على بطاقتك وتأشيرتك.",
  "service.paths.claim.chancenkarteDuration.fallback":
    "مدة البحث عن عمل التي تحددها البعثة الألمانية",
  "service.paths.claim.chancenkarteWork.label":
    "العمل المسموح به في Chancenkarte",
  "service.paths.claim.chancenkarteWork.value":
    "عمل بدوام جزئي وعمل تجريبي ضمن حدود البطاقة",
  "service.paths.claim.chancenkarteWork.detail":
    "اسأل البعثة الألمانية عن حدود الساعات والعمل التجريبي الحالية قبل الاعتماد على هذا الدخل.",
  "service.paths.claim.chancenkarteWork.fallback":
    "قواعد العمل المطبوعة على Chancenkarte الخاصة بك",

  /* ---------- المسارات التفاعلية: الخطوات ---------- */
  "service.paths.step.quick-check.title": "أجرِ Quick-Check الرسمي",
  "service.paths.step.quick-check.body":
    "أجب عن Quick-Check للحكومة الاتحادية لخطتك: العمل أو الدراسة أو التدريب المهني أو تأسيس شركة أو البحث. يؤكد مسار التأشيرة المناسب لحالتك قبل أن تنفق المال على المستندات أو الدورات.",
  "service.paths.step.quick-check.document.0":
    "إجاباتك في Quick-Check (لقطة شاشة أو PDF)",
  "service.paths.step.aps-certificate.title": "اطلب شهادة APS",
  "service.paths.step.aps-certificate.body":
    "{note} تتحقق APS من مستنداتك الأكاديمية قبل أن تعالجها البعثة الألمانية أو الجامعة. ابدأ مبكرًا — تشمل العملية فحص المستندات وفي بعض الحالات مقابلة.",
  "service.paths.step.aps-certificate.document.0":
    "كشوف الدرجات الأكاديمية والشهادات",
  "service.paths.step.aps-certificate.document.1": "نسخة من جواز السفر",
  "service.paths.step.aps-certificate.document.2":
    "نموذج طلب APS وإيصال الرسوم",
  "service.paths.step.apostille-documents.title":
    "صدّق وثائقك الرسمية بـ Apostille",
  "service.paths.step.apostille-documents.body":
    "يمكن عادةً تصديق الوثائق الصادرة في {country} بـ Apostille. {note} اسأل كل جهة مستلمة عن المستندات التي تحتاجها وما إذا كانت تحتاج أيضًا إلى ترجمة ألمانية معتمدة. تؤكد Apostille التوقيع لا محتوى الوثيقة.",
  "service.paths.step.apostille-documents.document.0":
    "شهادة الميلاد (إذا لزمت)",
  "service.paths.step.apostille-documents.document.1":
    "شهادات التخرج وكشوف الدرجات",
  "service.paths.step.apostille-documents.document.2":
    "شهادة الشرطة أو غيرها من الشهادات التي تطلبها السلطة",
  "service.paths.step.apostille-documents.document.3":
    "ترجمات ألمانية معتمدة عند الحاجة",
  "service.paths.step.legalise-documents.title":
    "صدّق مستنداتك قنصليًا لدى البعثة الألمانية",
  "service.paths.step.legalise-documents.body":
    "{note} تؤكد البعثة الألمانية سلسلة الوثائق كاملة. احجز الموعد واطلب قائمة المستندات الدقيقة قبل الدفع مقابل الترجمات.",
  "service.paths.step.legalise-documents.document.0":
    "المستندات الأصلية ونسخ منها",
  "service.paths.step.legalise-documents.document.1":
    "ترجمات ألمانية وفق متطلبات البعثة (معتمدة أو محلَّفة عند الطلب)",
  "service.paths.step.legalise-documents.document.2":
    "تأكيد موعد البعثة الألمانية",
  "service.paths.step.check-document-authentication.title":
    "تحقق من طريقة توثيق مستنداتك",
  "service.paths.step.check-document-authentication.body":
    "{note} ابدأ من جدول حالة HCCH والبعثة الألمانية المسؤولة عن بلد إقامتك. لا تدفع مقابل الاعتماد حتى تؤكد الجهة المستلمة ما تحتاجه.",
  "service.paths.step.check-document-authentication.document.0":
    "قائمة المستندات التي تطلبها السلطة",
  "service.paths.step.check-document-authentication.document.1":
    "نسخة من جواز السفر",
  "service.paths.step.check-document-authentication.document.2":
    "قائمة تحقق البعثة الألمانية",
  "service.paths.step.recognitionStudy.title": "تحقق من شهاداتك للقبول الجامعي",
  "service.paths.step.recognitionStudy.body":
    "تتحقق الجامعات الألمانية وuni-assist من شهادة إنهاء المدرسة والشهادة السابقة. قد تُطلب تقييم ZAB للشهادة الأجنبية، وتطلب بعض البرامج تقييمًا تخصصيًا. أكّد قائمة المستندات مع كل جامعة قبل التقديم.",
  "service.paths.step.recognitionStudy.document.0": "شهادة إنهاء المدرسة",
  "service.paths.step.recognitionStudy.document.1":
    "شهادة التخرج وكشوف الدرجات",
  "service.paths.step.recognitionStudy.document.2": "تقييم ZAB إذا طُلب",
  "service.paths.step.recognitionStudy.document.3": "ترجمات معتمدة عند الحاجة",
  "service.paths.step.recognition.title.required": "احصل على اعتماد مؤهلك",
  "service.paths.step.recognition.title.recommended":
    "احصل على بيان مقارنة (مُوصى به)",
  "service.paths.step.recognition.title.check":
    "تحقق مما إذا كان مؤهلك يحتاج إلى اعتماد",
  "service.paths.step.language-exam.title":
    "احجز اختبار اللغة الذي يتطلبه مسارك",
  "service.paths.step.language-exam.body":
    "{note} تعتمد المتطلبات على مهنتك وصاحب العمل وسلطة الاعتراف ومسار التأشيرة. أكّد المستوى الدقيق كتابيًا قبل حجز دورة أو اختبار. تشمل الشهادات المقبولة Goethe وtelc وTestDaF وÖSD، حسب الجهة الطالبة.",
  "service.paths.step.language-exam.document.0":
    "تأكيد التسجيل أو نتيجة الاختبار",
  "service.paths.step.language-exam.document.1":
    "متطلب اللغة المكتوب من السلطة",
  "service.paths.step.job-offer.title": "أمّن عرض عمل مؤهلًا",
  "service.paths.step.job-offer.body":
    "يجب أن تتوافق وظيفتك مع مؤهلك. اسأل صاحب العمل عما إذا كان سيستخدم إجراء العمالة المؤهلة المعجّل (beschleunigtes Fachkräfteverfahren)، حيث يبدأ صاحب العمل الإجراء لدى سلطة الأجانب المحلية. لا يكفي المسمّى الوظيفي وحده — يجب أن تتوافق المهام والراتب مع مسار التأشيرة.",
  "service.paths.step.job-offer.document.0": "عقد عمل أو عرض عمل موقّع",
  "service.paths.step.job-offer.document.1": "وصف الوظيفة والمهام",
  "service.paths.step.job-offer.document.2": "إثبات أن الوظيفة تتوافق مع مؤهلك",
  "service.paths.step.work.apply-visa.title":
    "تقدّم بطلب البطاقة الزرقاء أو تأشيرة عامل مؤهل",
  "service.paths.step.work.apply-visa.titleNoBlueCard":
    "تقدّم بطلب تأشيرة عامل مؤهل",
  "service.paths.step.work.apply-visa.body":
    "قدّم الطلب لدى البعثة الألمانية المسؤولة عن بلد إقامتك. يعتمد المسار على مؤهلك وراتبك ومهنتك. تحقق من حد الراتب الحالي قبل توقيع العقد، واحفظ مستندات الاعتراف أو ZAB في الملف نفسه مع جواز سفرك.",
  "service.paths.step.work.apply-visa.document.0": "جواز السفر وصور بيومترية",
  "service.paths.step.work.apply-visa.document.1": "طلب تأشيرة مكتمل",
  "service.paths.step.work.apply-visa.document.2": "عرض عمل أو عقد توظيف",
  "service.paths.step.work.apply-visa.document.3": "مؤهل معترف به أو بيان ZAB",
  "service.paths.step.work.apply-visa.document.4": "إثبات مستوى اللغة",
  "service.paths.step.work.apply-visa.document.5": "تأمين صحي للفترة الأولى",
  "service.paths.step.chancenkarte-check.title":
    "تحقق مما إذا كانت Chancenkarte تناسبك",
  "service.paths.step.chancenkarte-check.body":
    "تتيح لك Chancenkarte دخول ألمانيا للبحث عن عمل. تحتاج إلى مؤهل معترف به أو مسار النقاط، وألمانية أو إنجليزية بمستوى الأساس المطلوب، وإثبات قدرتك على تغطية تكاليف معيشتك. استخدم Quick-Check الرسمي قبل الدفع مقابل أي شيء.",
  "service.paths.step.chancenkarte-check.document.0": "مستندات المؤهل",
  "service.paths.step.chancenkarte-check.document.1": "شهادة اللغة",
  "service.paths.step.chancenkarte-check.document.2": "سيرة ذاتية",
  "service.paths.step.chancenkarte-check.document.3": "إثبات الموارد المالية",
  "service.paths.step.chancenkarte-funds.title": "رتّب إثبات الموارد المالية",
  "service.paths.step.chancenkarte-funds.body":
    "يجب أن تثبت قدرتك على تغطية تكاليف معيشتك أثناء البحث عن عمل. تشمل الإثباتات المقبولة حسابًا مجمدًا أو تعهدًا بالدعم أو أدلة أخرى تقبلها البعثة الألمانية. تحقق من المبلغ الحالي ومزوّدي الخدمة المقبولين لدى بعثتك الألمانية — يتغير الرقم بمرور الوقت.",
  "service.paths.step.chancenkarte-funds.document.0":
    "تأكيد الحساب المجمد أو تعهد بالدعم أو إثبات مقبول آخر",
  "service.paths.step.chancenkarte-funds.document.1":
    "كشوف الحساب المصرفي إذا طُلبت",
  "service.paths.step.jobseeker.apply-visa.title": "تقدّم بطلب Chancenkarte",
  "service.paths.step.jobseeker.apply-visa.body":
    "قدّم الطلب لدى البعثة الألمانية المسؤولة عن بلد إقامتك. تُصدر البطاقة لمدة بحث عن عمل محدودة؛ تحقق من المدة الحالية وقواعد العمل بدوام جزئي والعمل التجريبي قبل حجز الرحلات.",
  "service.paths.step.jobseeker.apply-visa.document.0":
    "جواز السفر وصور بيومترية",
  "service.paths.step.jobseeker.apply-visa.document.1":
    "طلب Chancenkarte مكتمل",
  "service.paths.step.jobseeker.apply-visa.document.2":
    "مستندات المؤهل أو إثبات النقاط",
  "service.paths.step.jobseeker.apply-visa.document.3": "إثبات الموارد المالية",
  "service.paths.step.jobseeker.apply-visa.document.4":
    "تأمين صحي للفترة الأولى",
  "service.paths.step.university-admission.title":
    "احصل على القبول في جامعة ألمانية",
  "service.paths.step.university-admission.body":
    "قدّم مباشرة أو عبر uni-assist حسب البرنامج. تحقق مما إذا كانت شهادة إنهاء المدرسة أو شهادتك معترفًا بها، وما إذا كان البرنامج يتطلب إتقان الألمانية أو الإنجليزية. احفظ خطاب القبول ومتطلب اللغة للبرنامج في ملف التأشيرة.",
  "service.paths.step.university-admission.document.0": "شهادة إنهاء المدرسة",
  "service.paths.step.university-admission.document.1": "كشوف درجات الدراسة",
  "service.paths.step.university-admission.document.2": "شهادة اللغة",
  "service.paths.step.university-admission.document.3":
    "سيرة ذاتية وخطاب دافع إذا طُلب",
  "service.paths.step.university-admission.document.4": "خطاب القبول",
  "service.paths.step.proof-of-funds.title":
    "رتّب حسابك المجمد أو منحتك الدراسية",
  "service.paths.step.proof-of-funds.body":
    "يحتاج المتقدمون لتأشيرة الطالب عادةً إلى إثبات موارد مالية للسنة الأولى. الحساب المجمد (Sperrkonto) شائع؛ وقد تُحتسب أيضًا المنح الدراسية أو تعهد بالدعم. تحقق من المبلغ الحالي ومزوّدي الخدمة المقبولين لدى البعثة الألمانية — فهو يتغير بمرور الوقت.",
  "service.paths.step.proof-of-funds.document.0":
    "تأكيد الحساب المجمد أو قرار المنحة",
  "service.paths.step.proof-of-funds.document.1": "تعهد بالدعم إن وُجد",
  "service.paths.step.proof-of-funds.document.2": "بيانات مصرفية للتحويل",
  "service.paths.step.study.apply-visa.title": "تقدّم بطلب تأشيرة طالب",
  "service.paths.step.study.apply-visa.body":
    "قدّم الطلب لدى البعثة الألمانية المسؤولة عن بلد إقامتك مع خطاب القبول وإثبات الموارد المالية والتأمين الصحي وشهادة اللغة. تحقق قبل الموعد مما إذا كانت شهادتك تحتاج إلى تقييم ZAB.",
  "service.paths.step.study.apply-visa.document.0": "جواز السفر وصور بيومترية",
  "service.paths.step.study.apply-visa.document.1": "خطاب القبول",
  "service.paths.step.study.apply-visa.document.2": "إثبات الموارد المالية",
  "service.paths.step.study.apply-visa.document.3": "تأمين صحي",
  "service.paths.step.study.apply-visa.document.4": "شهادة اللغة",
  "service.paths.step.study.apply-visa.document.5": "تقييم ZAB إذا لزم",
  "service.paths.step.training-place.title":
    "اعثر على مقعد تدريب مهني (Ausbildung)",
  "service.paths.step.training-place.body":
    "ابحث في لوحة الوظائف الرسمية وقدّم مبكرًا. يجب أن تستوفي شهاداتك المدرسية ومستوى ألمانيتك متطلبات صاحب العمل؛ وتتطلب بعض المهن أيضًا اعترافًا بمؤهلك المهني السابق. عقد التدريب هو أساس التأشيرة.",
  "service.paths.step.training-place.document.0": "عقد تدريب أو عرض موقّع",
  "service.paths.step.training-place.document.1":
    "الشهادات المدرسية والسيرة الذاتية",
  "service.paths.step.training-place.document.2": "شهادة اللغة الألمانية",
  "service.paths.step.training-place.document.3":
    "قرار الاعتراف إذا كانت المهنة تتطلبه",
  "service.paths.step.vocational.apply-visa.title":
    "تقدّم بطلب تأشيرة تدريب مهني",
  "service.paths.step.vocational.apply-visa.body":
    "تحتاج إلى عقد تدريب ومستوى اللغة الذي يتطلبه صاحب العمل والبعثة الألمانية. تحقق قبل التقديم مما إذا كان مؤهلك السابق يحتاج إلى اعتراف، واحفظ مراسلات الاعتراف مع مستندات التأشيرة.",
  "service.paths.step.vocational.apply-visa.document.0":
    "جواز السفر وصور بيومترية",
  "service.paths.step.vocational.apply-visa.document.1": "عقد تدريب",
  "service.paths.step.vocational.apply-visa.document.2": "الشهادات المدرسية",
  "service.paths.step.vocational.apply-visa.document.3": "شهادة اللغة",
  "service.paths.step.vocational.apply-visa.document.4":
    "قرار الاعتراف إذا لزم",
  "service.paths.step.vocational.apply-visa.document.5":
    "تأمين صحي للفترة الأولى",
  "service.paths.step.arrival-prep.title": "استعد لأسبوعك الأول",
  "service.paths.step.arrival-prep.body":
    "رتّب سكنًا مؤقتًا والسفر والتأمين الصحي قبل الطيران. احفظ نسخًا رقمية وورقية من جواز سفرك وتأشيرتك وعقدك وتأمينك. سجّل عنوان مكتب التسجيل المحلي وساعات عمله.",
  "service.paths.step.arrival-prep.document.0": "جواز السفر والتأشيرة",
  "service.paths.step.arrival-prep.document.1": "حجز السفر والإقامة",
  "service.paths.step.arrival-prep.document.2": "تأكيد التأمين الصحي",
  "service.paths.step.arrival-prep.document.3": "نسخ من عقدك وشهاداتك",
  "service.paths.step.anmeldung.title": "سجّل عنوانك (Anmeldung)",
  "service.paths.step.anmeldung.body":
    "سجّل عنوانك لدى مكتب تسجيل السكان المحلي (Bürgeramt) بعد الانتقال. تحتاج إلى جواز سفرك وتأشيرتك أو وثيقة إقامتك وتأكيد من المالك (Wohnungsgeberbestätigung). احجز الموعد مبكرًا — تختلف أوقات الانتظار حسب المدينة.",
  "service.paths.step.anmeldung.document.0": "جواز السفر",
  "service.paths.step.anmeldung.document.1":
    "تأكيد المالك (Wohnungsgeberbestätigung)",
  "service.paths.step.anmeldung.document.2": "عقد الإيجار أو تأكيد الانتقال",
  "service.paths.step.residence-permit.title": "تقدّم بطلب تصريح الإقامة",
  "service.paths.step.residence-permit.body":
    "احجز موعدًا لدى سلطة الأجانب المحلية (Ausländerbehörde) قبل انتهاء تأشيرتك. أحضر جواز سفرك وصورة بيومترية وتأمينك وإثبات الدخل أو الموارد المالية ومستندات مؤهلك. الموعد ليس تلقائيًا — احجزه بمجرد حصولك على تسجيل العنوان.",
  "service.paths.step.residence-permit.document.0": "جواز السفر والتأشيرة",
  "service.paths.step.residence-permit.document.1": "صورة بيومترية",
  "service.paths.step.residence-permit.document.2": "تأمين صحي",
  "service.paths.step.residence-permit.document.3":
    "إثبات الدخل أو الموارد المالية",
  "service.paths.step.residence-permit.document.4": "مستندات المؤهل",
  "service.paths.step.residence-permit.document.5": "تأكيد Anmeldung",
  "service.paths.step.admin-setup.title":
    "جهّز الحساب المصرفي والرقم الضريبي والتأمين",
  "service.paths.step.admin-setup.body":
    "افتح حسابًا مصرفيًا ألمانيًا، وفعّل رقم التعريف الضريبي (Steuer-ID)، وأكّد تأمينك الصحي. يحتاج بعض أصحاب العمل إلى رقمك الضريبي قبل أول كشف رواتب. احفظ تأكيد التسجيل — ستطلبه عدة جهات.",
  "service.paths.step.admin-setup.document.0": "تأكيد Anmeldung",
  "service.paths.step.admin-setup.document.1": "جواز السفر",
  "service.paths.step.admin-setup.document.2": "عقد عمل أو خطاب قبول",
  "service.paths.step.admin-setup.document.3": "تأكيد العضوية في التأمين الصحي",
  "service.paths.step.start-life.title": "ابدأ العمل أو الدراسة وابنِ شبكتك",
  "service.paths.step.start-life.body":
    "التحق بدورة لغة أو شبكة مهنية أو نادٍ محلي. تكون أشهرك الأولى أسهل مع مجموعة صغيرة من الأشخاص الذين يستطيعون شرح الأنظمة المحلية. احفظ نسخًا من كل خطاب رسمي حتى تعرف أنك لم تعد بحاجة إليه.",
  "service.paths.step.start-life.document.0":
    "أول كشف راتب أو تأكيد التسجيل الدراسي",
  "service.create.pricing.priceLocked":
    "لهذه الخدمة طلب بالفعل. يمكنك تحديث الوصف والصور والأسماء، لكن الأسعار وهيكل الباقات أو الدفعات مقفلة.",
  "service.booking.deliveryTime": "التسليم خلال {days} يوم",
  "service.create.media.highlighted": "الوسائط المميزة (تظهر أولاً)",
  "service.create.media.firstBadge": "أولاً",
  "service.create.media.uploadFirst": "ارفع أول صورة أو فيديو",
  "service.create.media.imageRequired":
    "أضف صورة واحدة على الأقل — تُستخدم كصورة مصغرة للخدمة في البحث والمشاركة الاجتماعية.",
  "service.create.media.images": "صور",
  "service.create.media.videos": "فيديو",
  "service.create.media.highlightHint":
    "استخدم «إظهار أولاً» على أي صورة أو فيديو ليكون أول ما يراه الزوار.",
  "service.create.media.showFirst": "إظهار أولاً",
  "service.create.media.addMedia": "إضافة صور أو فيديو",
  "service.timeline.attach": "إرفاق",
  "service.timeline.attachMedia": "إرفاق وسائط",
  "service.timeline.removeAttachment": "إزالة المرفق",
  "service.timeline.pinnedItems": "مثبّت",
  "service.timeline.latestUpdates": "أحدث التحديثات",
  "service.timeline.pinPost": "تثبيت المنشور",
  "service.timeline.unpinPost": "إلغاء تثبيت المنشور",
  "service.timeline.pinComment": "تثبيت التعليق",
  "service.timeline.unpinComment": "إلغاء تثبيت التعليق",
  "service.timeline.deleteComment": "حذف",
  "service.timeline.deleteCommentTitle": "حذف هذا التعليق؟",
  "service.timeline.deleteCommentBody":
    "سيتم حذف تعليق {name} وجميع الردود. لا يمكن التراجع عن هذا الإجراء.",
  "service.timeline.deleteCommentConfirm": "حذف التعليق",
  "service.timeline.deleteCommentCancel": "الاحتفاظ بالتعليق",

  /* ---------- Individual session calendar ---------- */
  "service.schedule.label": "تقويم الجلسات",
  "service.schedule.hint":
    "انقر على تاريخ لإضافة جلسة، وانقر على التاريخ المحدد مرة أخرى لإزالتها. جلسة واحدة لكل يوم. تُعرض الأوقات بتوقيتك المحلي.",
  "service.schedule.total": "{sessions} · {hours} ساعة إجمالًا",
  "service.schedule.hoursTotal": "{hours} ساعة إجمالًا",
  "service.schedule.sessionOne": "جلسة واحدة",
  "service.schedule.sessionMany": "{count} جلسات",
  "service.schedule.noSessions": "لا توجد جلسات مجدولة",
  "service.schedule.bulkTitle": "الوقت نفسه في كل يوم",
  "service.schedule.bulkHint":
    "حدّد وقت البدء والانتهاء ثم طبّقه على كل الأيام المجدولة، ويمكنك تعديل أي يوم على حدة أدناه.",
  "service.schedule.applyToAll": "تطبيق على كل الأيام",
  "service.schedule.bulkApplied": "تم تطبيق {time} على {count} أيام.",
  "service.schedule.selectedDay": "جلسة يوم {date}",
  "service.schedule.selectedDayEmpty": "لا توجد جلسة يوم {date}",
  "service.schedule.dayTotal": "{hours} ساعة في هذا اليوم",
  "service.schedule.dayEmptyHint":
    "انقر على تاريخ في التقويم لجدولة جلسة.",
  "service.schedule.startTime": "البدء",
  "service.schedule.endTime": "الانتهاء",
  "service.schedule.invalidTime":
    "يجب أن يكون وقت الانتهاء بعد وقت البدء.",
  "service.schedule.addSession": "إضافة جلسة في هذا اليوم",
  "service.schedule.removeSession": "إزالة الجلسة في {time}",
  "service.schedule.previousMonth": "الشهر السابق",
  "service.schedule.nextMonth": "الشهر التالي",
  "service.schedule.calendarAria": "تقويم جلسات {month}",
  "service.schedule.dayAria": "{date}، جلسة {range}",
  "service.schedule.dayAriaEmpty": "{date}، لا توجد جلسة",
  "service.schedule.meetingLink": "رابط اجتماع ثابت",
  "service.schedule.meetingLinkHint":
    "يُستخدم رابط واحد لكل الجلسات. يراه العملاء في صفحة الخدمة وفي طلبهم.",
  "service.schedule.meetingLinkPlaceholder":
    "https://meet.example.com/your-room",
  "service.schedule.meetingLinkInvalid":
    "أدخل رابطًا كاملًا يبدأ بـ http:// أو https://.",
  "service.schedule.meetingLinkOpen": "فتح رابط الاجتماع",
  "service.create.details.sessionsInvalid":
    "كل جلسة مجدولة تحتاج إلى تاريخ ووقت انتهاء بعد وقت البدء.",
  "service.create.details.meetingLinkInvalid":
    "يجب أن يكون رابط الاجتماع عنوانًا كاملًا يبدأ بـ http:// أو https://.",
  "service.create.review.sessionsRow": "تقويم الجلسات",
  "service.create.review.sessionsValue":
    "{sessions} · {hours} ساعة إجمالًا",
  "service.create.review.sessionsNone": "غير مجدولة",
  "service.create.review.courseSessionsRow": "الجدول الزمني للدورة",
  "service.create.review.courseSessionsValue":
    "{sessions} · {hours} ساعة إجمالًا",
  "service.create.review.firstSessionRow": "أول جلسة",
  "service.create.review.meetingLinkRow": "رابط الاجتماع",
  "service.create.success.scheduleHint":
    "يرى العملاء هذه التواريخ وإجمالي الساعات في صفحة خدمتك.",
  "service.booking.scheduleTitle": "جدول الجلسات",
  "service.booking.meetingLink": "فتح رابط الاجتماع",
  "service.create.review.saveLiveChanges": "حفظ التغييرات (يبقى منشورًا)",
  "service.create.review.submitForReview": "إرسال التغييرات للمراجعة",
  "service.create.review.liveReviewTitle": "إيقاف نشر هذا العرض مؤقتًا للمراجعة؟",
  "service.create.review.liveReviewBody": "سيؤدي إرسال التغييرات إلى إخفاء {title} أثناء مراجعة فريق Germany Assist له. احفظ التغييرات دون إرسال للإبقاء على العرض منشورًا.",
  "service.create.review.liveReviewConfirm": "إرسال للمراجعة",
  "service.create.review.keepLive": "إبقاؤه منشورًا",
  "service.create.review.submitErrorTitle": "تعذّر حفظ خدمتك",
  "service.create.review.submitErrorHint":
    "يرجى تصحيح هذه النقاط والمحاولة مرة أخرى:",
  "service.create.review.saveFailedTitle": "تعذّر حفظ الخدمة",
  "service.create.review.saveFailedFallback":
    "تعذّر حفظ خدمتك. يرجى المحاولة مرة أخرى.",
};

export default messages;
