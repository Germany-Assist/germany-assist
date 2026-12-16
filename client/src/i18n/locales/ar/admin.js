const messages = {
  "admin.common.view": "عرض",
  "admin.common.edit": "تعديل",
  "admin.common.delete": "حذف",
  "admin.common.refresh": "تحديث",
  "admin.common.action": "إجراء",
  "admin.common.status": "الحالة",
  "admin.common.couldNotLoad": "تعذّر التحميل",
  "admin.common.serverError": "خطأ داخلي في الخادم.",
  "admin.common.enterReason": "أدخل السبب…",

  "admin.status.all": "الكل",
  "admin.status.active": "نشط",
  "admin.status.completed": "مكتمل",
  "admin.status.cancelled": "ملغى",
  "admin.status.archived": "مؤرشف",
  "admin.status.pending": "قيد الانتظار",
  "admin.status.approved": "معتمد",
  "admin.status.rejected": "مرفوض",
  "admin.status.draft": "مسودة",
  "admin.status.paused": "موقوف مؤقتًا",
  "admin.status.unverified": "غير موثّق",
  "admin.status.notVerified": "غير موثّق",
  "admin.status.pendingReview": "بانتظار المراجعة",
  "admin.status.unknown": "غير معروف",

  "admin.general.title": "نظرة عامة للإدارة",
  "admin.general.subtitle":
    "لمحة مباشرة عن الخدمات والطلبات والمالية والموافقات التي تنتظر فريقك.",
  "admin.general.loading": "جارٍ تحميل نظرة عامة للإدارة",
  "admin.general.loadingSubtitle":
    "جارٍ تحميل نشاط المنصة والموافقات…",
  "admin.general.unavailableTitle": "النظرة العامة غير متاحة",
  "admin.general.unavailableBody":
    "تعذّر تحميل إحصائيات الإدارة. تحقّق من اتصالك وحاول مرة أخرى.",
  "admin.general.partialError":
    "تعذّر تحميل بعض الإحصائيات. تعرض البطاقات المتأثرة «—».",
  "admin.general.overviewAria": "نظرة عامة على المنصة",
  "admin.general.servicesHint":
    "{live} منشورة · {pending} قيد الانتظار",
  "admin.general.orderTotal": "إجمالي الطلبات",
  "admin.general.disputesAwaiting":
    "نزاعات بانتظار الحل: {count}",
  "admin.general.usersHint": "المشرفون والعملاء ومزوّدو الخدمة",
  "admin.general.heldInEscrowAmount": "{amount} محتجز في الضمان",
  "admin.general.pendingDesc": "مهام بانتظار قرار من الإدارة.",
  "admin.general.waiting": "{count} بانتظار الإجراء",
  "admin.general.allClear": "لا شيء معلّق",
  "admin.general.noApprovals": "لا توجد موافقات معلّقة",
  "admin.general.noApprovalsHint":
    "ستظهر هنا الخدمات الجديدة المقدّمة وطلبات التحقق.",
  "admin.general.serviceApprovals": "موافقات الخدمات",
  "admin.general.serviceApprovalsHint":
    "خدمات جديدة بانتظار النشر.",
  "admin.general.verificationRequests": "طلبات التحقق",
  "admin.general.verificationRequestsHint":
    "فحص هوية مزوّد الخدمة وفئته.",
  "admin.general.platformFinance": "مالية المنصة",
  "admin.general.financeUnavailable":
    "إحصائيات المالية غير متاحة.",
  "admin.general.grossRevenue": "إجمالي الإيرادات",
  "admin.general.heldInEscrow": "محتجز في الضمان",
  "admin.general.openFinance": "فتح المالية",
  "admin.general.servicesUnavailable":
    "إحصائيات الخدمات غير متاحة.",
  "admin.general.total": "الإجمالي",
  "admin.general.live": "منشور",
  "admin.general.manageServices": "إدارة الخدمات",
  "admin.general.verificationQueue": "قائمة انتظار التحقق",
  "admin.general.verificationUnavailable":
    "إحصائيات التحقق غير متاحة.",
  "admin.general.pendingVerification":
    "طلب/طلبات تحقق قيد الانتظار",
  "admin.general.reviewRequests": "مراجعة الطلبات",
  "admin.general.quickActions": "إجراءات سريعة",
  "admin.general.manageUsers": "إدارة المستخدمين",
  "admin.general.reviewOrders": "مراجعة الطلبات",
  "admin.general.serviceProviders": "مزوّدو الخدمة",

  "admin.events.create": "إنشاء فعالية",
  "admin.events.subtitle":
    "أنشئ الجلسات المباشرة المجانية المعروضة على المزوّدين والعملاء وأدِرها.",
  "admin.events.validation.title": "أضف عنوانًا للفعالية.",
  "admin.events.validation.description":
    "يجب ألا يقل الوصف عن 100 حرف.",
  "admin.events.validation.date": "اختر تاريخ الفعالية.",
  "admin.events.validation.startTime": "اختر وقت البداية.",
  "admin.events.validation.deadline": "اختر موعد إغلاق التسجيل.",
  "admin.events.validation.deadlineAfterDate":
    "يجب أن يكون الموعد النهائي في تاريخ الفعالية أو قبله.",
  "admin.events.validation.link":
    "أدخل رابط فعالية صالحًا (https://…).",
  "admin.events.validation.capacity":
    "يجب أن تكون السعة عددًا صحيحًا بين 1 و500.",
  "admin.events.validation.thumbnail":
    "ارفع صورة JPG أو PNG أو WebP (بحد أقصى 5 ميغابايت).",
  "admin.events.validation.recording":
    "يجب أن يكون رابط التسجيل رابط http:// أو https:// صالحًا.",
  "admin.events.updated": "تم تحديث الفعالية.",
  "admin.events.published": "تم نشر الفعالية.",
  "admin.events.markedCancelled": "تم وضع الفعالية كملغاة.",
  "admin.events.markedArchived": "تم وضع الفعالية كمؤرشفة.",
  "admin.events.markedCompleted": "تم وضع الفعالية كمكتملة.",
  "admin.events.markedActive": "تم وضع الفعالية كنشطة.",
  "admin.events.stats.active": "الفعاليات النشطة",
  "admin.events.stats.activeHint": "التسجيل مفتوح",
  "admin.events.stats.registrations": "إجمالي التسجيلات",
  "admin.events.stats.allTime": "منذ البداية",
  "admin.events.stats.recordings": "الجلسات المكتملة",
  "admin.events.count": "الفعاليات: {count}",
  "admin.events.adminOnly":
    "يمكن للمشرفين فقط نشر فعاليات المنصة أو تعديلها.",
  "admin.events.loading": "جارٍ تحميل الفعاليات…",
  "admin.events.emptyTitle": "لا توجد فعاليات في هذا العرض",
  "admin.events.emptyText":
    "انشر جلسة مجانية لمزوّدي الخدمة والعملاء.",
  "admin.events.table.event": "الفعالية",
  "admin.events.table.dateTime": "التاريخ والوقت",
  "admin.events.table.capacity": "السعة",
  "admin.events.table.actions": "الإجراءات",
  "admin.events.editTitle": "تعديل الفعالية",
  "admin.events.publishHint":
    "يُنشر فورًا لمزوّدي الخدمة والعملاء.",
  "admin.events.fields.title": "عنوان الفعالية",
  "admin.events.fields.titleHint": "{count}/80 حرفًا",
  "admin.events.fields.titlePlaceholder":
    "مثال: كيفية التقديم على تأشيرة طالب ألمانية",
  "admin.events.fields.description": "الوصف",
  "admin.events.fields.descriptionHint":
    "{count}/2000 · 100 حرف على الأقل",
  "admin.events.fields.descriptionPlaceholder":
    "جدول الأعمال والجمهور المستهدف والنتيجة",
  "admin.events.fields.date": "التاريخ",
  "admin.events.fields.startTime": "وقت البداية",
  "admin.events.fields.timezone": "المنطقة الزمنية",
  "admin.events.fields.deadline": "موعد إغلاق التسجيل",
  "admin.events.fields.capacity": "الحد الأقصى للمشاركين",
  "admin.events.fields.pricing": "التسعير",
  "admin.events.fields.pricingHint": "جميع الفعاليات مجانية.",
  "admin.events.fields.freeValue": "مجاني — 0.00 €",
  "admin.events.fields.link": "رابط الفعالية",
  "admin.events.fields.linkHint":
    "رابط Zoom أو Teams أو رابط جلسة آخر.",
  "admin.events.fields.thumbnail": "صورة الفعالية",
  "admin.events.fields.thumbnailHint":
    "اختياري · ارفع صورة JPG أو PNG أو WebP (بحد أقصى 5 ميغابايت، ونسبة 4:3 هي الأفضل).",
  "admin.events.fields.notes": "ملاحظات للمشاركين",
  "admin.events.fields.notesHint": "{count}/500 حرفًا",
  "admin.events.fields.recordingUrl": "رابط التسجيل",
  "admin.events.fields.recordingUrlHint":
    "اختياري · انشر تسجيل الجلسة للمشاركين بعد انتهائها.",
  "admin.events.fields.notesPlaceholder":
    "أي شيء على المشاركين تجهيزه",
  "admin.events.publish": "نشر الفعالية",
  "admin.events.freeBadge": "مجاني",
  "admin.events.alwaysRecorded": "يتضمن تسجيلًا",
  "admin.events.host": "المضيف",
  "admin.events.notes": "ملاحظات",
  "admin.events.registeredOf": "{registered} / {capacity} مسجّل",
  "admin.events.openLink": "فتح الرابط",
  "admin.events.markCompleted": "وضع كمكتملة",
  "admin.events.cancelEvent": "إلغاء الفعالية",
  "admin.events.archive": "أرشفة",
  "admin.events.reactivate": "إعادة التنشيط",

  "admin.finance.title": "المالية",
  "admin.finance.subtitle": "السجل التشغيلي والمدفوعات",
  "admin.finance.table.transaction": "المعاملة",
  "admin.finance.table.netPayout": "صافي الدفعة",
  "admin.finance.grossVolume": "إجمالي الحجم",
  "admin.finance.grossVolumeHint": "إجمالي الإيرادات المحققة",
  "admin.finance.safetyEscrow": "ضمان الأمان",
  "admin.finance.escrowHint": "محتجز لمدة 7 أيام",
  "admin.finance.disputed": "متنازع عليه",
  "admin.finance.disputedHint": "طلبات قيد المراجعة",
  "admin.finance.allStatuses": "كل الحالات",
  "admin.finance.allTypes": "كل الأنواع",
  "admin.finance.oneTime": "لمرة واحدة",
  "admin.finance.timeline": "الجدول الزمني",
  "admin.finance.onlyDisputed": "المتنازع عليها فقط",

  "admin.orders.viewService": "عرض الخدمة",
  "admin.orders.viewTimeline": "عرض الجدول الزمني",
  "admin.orders.subtitle":
    "كل الطلبات والمشترين والمزوّدين وحالات النزاع على المنصة.",
  "admin.orders.type": "نوع الطلب",
  "admin.orders.count": "{count} طلب",
  "admin.orders.clearFilters": "مسح التصفية",
  "admin.orders.emptyTitle": "لا توجد طلبات في هذا العرض",
  "admin.orders.emptyDescription":
    "عدّل تصفية الحالة أو النوع أو النزاع لرؤية المزيد من الطلبات.",
  "admin.orders.table.order": "الطلب",
  "admin.orders.table.service": "الخدمة",
  "admin.orders.table.buyer": "المشتري",
  "admin.orders.table.amount": "المبلغ",
  "admin.orders.table.dispute": "النزاع",
  "admin.orders.untitled": "خدمة بلا عنوان",

  "admin.services.title": "لوحة إدارة الخدمات",
  "admin.services.auditSubtitle": "تدقيق الخدمات",
  "admin.services.statusUpdated":
    "تم تحديث حالة الخدمة إلى: {status}.",
  "admin.services.updateFailed": "فشل التحديث",
  "admin.services.rejectionHistory": "سجل الرفض",
  "admin.services.noRejectionReason": "لم يُذكر سبب للرفض.",
  "admin.services.rejectPrompt":
    "يرجى إدخال سبب رفض هذه الخدمة.",
  "admin.services.confirmStatus":
    "هل تريد بالتأكيد تعيين حالة هذه الخدمة إلى {status}؟",
  "admin.services.confirmApproval": "تأكيد الاعتماد",
  "admin.services.rejectService": "رفض الخدمة",
  "admin.services.table.serviceProvider": "الخدمة ومزوّد الخدمة",
  "admin.services.table.inventory": "تفاصيل الخدمة",
  "admin.services.untitled": "خدمة بلا عنوان",
  "admin.services.unknownProvider": "مزوّد خدمة غير معروف",
  "admin.services.reason": "السبب: {reason}",
  "admin.services.approve": "اعتماد",
  "admin.services.reject": "رفض",
  "admin.services.history": "السجل",
  "admin.services.pause": "إيقاف مؤقت",
  "admin.services.resume": "استئناف",
  "admin.services.confirmPause": "تأكيد الإيقاف",
  "admin.services.confirmResume": "تأكيد الاستئناف",
  "admin.services.restored": "تمت استعادة الخدمة.",
  "admin.services.restore": "استعادة",
  "admin.services.restorePrompt":
    "استعادة هذه الخدمة المؤرشفة لتكون متاحة للعملاء مجددًا؟",
  "admin.services.metrics.total": "إجمالي الخدمات",
  "admin.services.metrics.live": "الخدمات المنشورة",
  "admin.services.searchPlaceholder":
    "ابحث عن الخدمات بالعنوان…",
  "admin.services.filters.drafts": "المسودات",

  "admin.serviceReview.eyebrow": "صحة الخدمة",
  "admin.serviceReview.title": "مقاييس التقييمات وسجل النزاعات",
  "admin.serviceReview.subtitle":
    "نشاط التقييمات المباشر لهذه الخدمة وسجل المزوّد الأوسع.",
  "admin.serviceReview.unavailableTitle": "مقاييس التقييمات غير متاحة",
  "admin.serviceReview.unavailableDescription":
    "لم يتضمّن رد الملف هذه المقاييس. أعد تحميل الصفحة أو حاول لاحقًا.",
  "admin.serviceReview.serviceEyebrow": "هذه الخدمة",
  "admin.serviceReview.cumulativeTitle": "التقييمات التراكمية عبر الزمن",
  "admin.serviceReview.cumulativeDescription":
    "التقييمات المضافة لهذه الخدمة، مجمّعة حسب التاريخ.",
  "admin.serviceReview.cumulativeLabel": "التقييمات التراكمية",
  "admin.serviceReview.periodLabel": "الفترة الزمنية",
  "admin.serviceReview.period.30d": "30 يومًا",
  "admin.serviceReview.period.90d": "90 يومًا",
  "admin.serviceReview.period.12m": "12 شهرًا",
  "admin.serviceReview.period.all": "كل الفترات",
  "admin.serviceReview.serviceTotalLabel": "تقييمات الخدمة",
  "admin.serviceReview.averageRatingLabel": "متوسط التقييم",
  "admin.serviceReview.windowReviews": "{count} خلال {period}",
  "admin.serviceReview.cumulativeBaseline":
    "يتضمن {count} تقييمًا سابقًا قبل هذه الفترة.",
  "admin.serviceReview.noReviewsTitle": "لا توجد تقييمات بعد",
  "admin.serviceReview.noReviewsDescription":
    "لم تستلم هذه الخدمة أي تقييمات.",
  "admin.serviceReview.pendingNoReviewsTitle":
    "لا تقييمات أثناء المراجعة",
  "admin.serviceReview.pendingNoReviewsDescription":
    "لا تزال الخدمة بانتظار الاعتماد، لذا لا يمكن للعملاء حجزها أو تقييمها بعد. لا تزال إجماليات المزوّد وسجل النزاعات في هذه الصفحة تشمل خدماته الأخرى.",
  "admin.serviceReview.chartAria":
    "عدد التقييمات التراكمي لخدمة {service} خلال الفترة المحددة",
  "admin.serviceReview.dataTableSummary":
    "عرض بيانات الجدول الزمني للتقييمات",
  "admin.serviceReview.dataTableDate": "التاريخ",
  "admin.serviceReview.dataTableCount": "جديد",
  "admin.serviceReview.dataTableCumulative": "تراكمي",
  "admin.serviceReview.baselineRow": "البداية ({date})",
  "admin.serviceReview.providerEyebrow": "أثر المزوّد",
  "admin.serviceReview.providerTitle": "إجماليات المزوّد",
  "admin.serviceReview.providerTotalReviews":
    "التقييمات في جميع الفئات",
  "admin.serviceReview.approvedServices": "الخدمات المعتمدة",
  "admin.serviceReview.totalDisputes": "النزاعات",
  "admin.serviceReview.categoriesTitle": "التقييمات حسب الفئة",
  "admin.serviceReview.categoriesDescription":
    "جميع تقييمات خدمات هذا المزوّد، مجمّعة حسب الفئة.",
  "admin.serviceReview.currentCategory": "الحالية",
  "admin.serviceReview.categoryCount": "{count} تقييم",
  "admin.serviceReview.noCategories": "لا توجد فئات للمزوّد بعد.",
  "admin.serviceReview.disputesEyebrow": "تصعيد المزوّد",
  "admin.serviceReview.disputesTitle": "سجل النزاعات",
  "admin.serviceReview.disputesDescription":
    "النزاعات التي فتحها العملاء ضد هذا المزوّد، الأحدث أولًا.",
  "admin.serviceReview.disputeCount": "{count} نزاع",
  "admin.serviceReview.disputesEmptyTitle": "لا توجد نزاعات مسجّلة",
  "admin.serviceReview.disputesEmptyDescription":
    "لم يفتح أي عميل نزاعًا ضد هذا المزوّد.",
  "admin.serviceReview.disputesCapped":
    "يُعرض أحدث {shown} من أصل {total} نزاعًا.",
  "admin.serviceReview.disputeService": "الخدمة: {service}",
  "admin.serviceReview.disputeClient": "العميل: {client}",
  "admin.serviceReview.disputeOrder": "الطلب #{order}",
  "admin.serviceReview.untitledService": "خدمة بلا عنوان",
  "admin.serviceReview.disputeNoDescription": "لم يُقدَّم وصف.",
  "admin.serviceReview.disputeResolutionNote": "ملاحظة الحل: {note}",
  "admin.serviceReview.disputeResolved": "حُلّ في {date}",
  "admin.serviceReview.providerLinkHint":
    "يفتح الملف العام للمزوّد في تبويب جديد",

  "admin.users.title": "سجل المستخدمين",
  "admin.users.subtitle":
    "إدارة بيانات الدخول وحالة التحقق",
  "admin.users.table.identity": "الهوية",
  "admin.users.table.providerType": "نوع مزوّد الخدمة",
  "admin.users.table.contact": "التواصل",
  "admin.users.table.joined": "تاريخ الانضمام",
  "admin.users.anonymous": "مستخدم مجهول",
  "admin.users.noPhone": "لا يوجد رقم هاتف",
  "admin.users.verify": "تحقق",
  "admin.users.allUsers": "كل المستخدمين",
  "admin.users.searchPlaceholder": "ابحث عن المستخدمين…",
  "admin.users.loadError": "تعذّر تحميل المستخدمين.",
  "admin.users.verifiedNotice": "تم التحقق من {name}.",
  "admin.users.verifyError": "تعذّر التحقق من الحساب.",
  "admin.users.detailsTitle": "تفاصيل المستخدم",
  "admin.users.identityVerified": "الهوية موثّقة",
  "admin.users.role": "الدور",
  "admin.users.providerType.freelancer": "مزوّد خدمة مستقل",
  "admin.users.providerType.company": "مزوّد خدمة شركة",
  "admin.users.providerType.school": "مزوّد خدمة مدرسة",

  "admin.createAdmin.title": "إنشاء مشرف جديد",
  "admin.createAdmin.subtitle":
    "أضف حساب مشرف يمكنه مراجعة الخدمات والمستخدمين والطلبات والنزاعات والمدفوعات.",
  "admin.createAdmin.formTitle": "بيانات حساب المشرف",
  "admin.createAdmin.formHint":
    "يسجّل المشرف الدخول بهذا البريد وكلمة المرور. تُرسل رسالة تحقق فورًا.",
  "admin.createAdmin.phoneHint": "رقم تواصل اختياري لسجل المشرف.",
  "admin.createAdmin.passwordHint":
    "8 أحرف على الأقل مع حرف كبير وحرف صغير ورقم ورمز.",
  "admin.createAdmin.submit": "إنشاء المشرف",
  "admin.createAdmin.success": "تم إنشاء حساب المشرف لـ {email}.",
  "admin.createAdmin.successHint":
    "شارك كلمة المرور بأمان. يجب على المشرف تأكيد بريده الإلكتروني قبل أن تفتح واجهات لوحة التحكم الحساب.",
  "admin.createAdmin.backToUsers": "العودة إلى المستخدمين",
  "admin.createAdmin.createAnother": "إنشاء مشرف آخر",
  "admin.createAdmin.securityNote":
    "المشرفون العامون وحدهم يمكنهم إنشاء حسابات المشرفين. لا يستطيع المشرف إنشاء مشرفين آخرين.",
  "admin.createAdmin.errorTitle": "تعذّر إنشاء المشرف",
  "admin.createAdmin.error": "تعذّر إنشاء حساب المشرف.",
  "admin.createAdmin.validation.firstName":
    "أدخل الاسم الأول بحد أدنى حرفين.",
  "admin.createAdmin.validation.lastName":
    "أدخل اسم العائلة بحد أدنى حرفين.",
  "admin.createAdmin.validation.email": "أدخل بريدًا إلكترونيًا صالحًا.",
  "admin.createAdmin.validation.passwordLength":
    "يجب ألا تقل كلمة المرور عن 8 أحرف.",
  "admin.createAdmin.validation.passwordStrength":
    "تحتاج كلمة المرور إلى أحرف كبيرة وصغيرة ورقم ورمز.",

  "admin.providers.subtitle":
    "جميع ملفات مزوّدي الخدمة على المنصة مع حالة التحقق والملف العام.",
  "admin.providers.new": "مزوّد خدمة جديد",
  "admin.providers.searchPlaceholder": "ابحث عن مزوّد بالاسم أو النوع أو الموقع…",
  "admin.providers.filterLabel": "تصفية المزوّدين حسب التحقق",
  "admin.providers.filter.all": "كل المزوّدين",
  "admin.providers.filter.verified": "موثّق",
  "admin.providers.filter.unverified": "غير موثّق",
  "admin.providers.emptyTitle": "لا يوجد مزوّدون مطابقون",
  "admin.providers.emptyDescription":
    "عدّل البحث أو التصفية، أو أنشئ مزوّد خدمة جديدًا.",
  "admin.providers.table.provider": "المزوّد",
  "admin.providers.table.type": "النوع",
  "admin.providers.table.location": "الموقع",
  "admin.providers.table.rating": "التقييم",
  "admin.providers.deleted": "تم حذف {name}.",
  "admin.providers.deleteError": "تعذّر حذف مزوّد الخدمة.",
  "admin.providers.deleteTitle": "حذف مزوّد الخدمة",
  "admin.providers.deleteWarning":
    "حذف {name}؟ سيُزال الملف من الكتالوج العام وقوائم المشرفين.",
  "admin.providers.confirmDelete": "حذف المزوّد",
  "admin.providers.count": "عرض {shown} من {total} مزوّد",

  "admin.verification.title": "مركز التحقق",
  "admin.verification.subtitle":
    "مراجعة طلبات امتثال مزوّدي الخدمة وإدارتها",
  "admin.verification.table.request": "الطلب",
  "admin.verification.requestTitle": "الطلب {id}",
  "admin.verification.providerLabel": "مزوّد الخدمة: {id}",
  "admin.verification.unknownSubmitter": "مرسل غير معروف",
  "admin.verification.viewProfile": "عرض الملف الشخصي",
  "admin.verification.downloadDocument": "تنزيل المستند",
  "admin.verification.downloadFailed": "تعذّر تنزيل هذا المستند.",
  "admin.verification.table.type": "نوع التحقق",
  "admin.verification.type.identity": "الهوية",
  "admin.verification.type.category": "الفئة",
  "admin.verification.typeWithCategory": "{type} · {category}",
  "admin.verification.table.attachments": "المرفقات",
  "admin.verification.openDocument": "فتح المستند",
  "admin.verification.openImage": "فتح الصورة",
  "admin.verification.noAssets": "لا توجد ملفات",
  "admin.verification.status.reviewRequired": "يلزم المراجعة",
  "admin.verification.status.adminRequested":
    "طلبت الإدارة تغييرات",
  "admin.verification.notes": "ملاحظات",
  "admin.verification.noNotes": "لا توجد ملاحظات",
  "admin.verification.leaveNote": "اترك ملاحظة",
  "admin.verification.submit": "إرسال",
  "admin.verification.notePlaceholder": "أرسل ملاحظة",
  "admin.verification.rejectPrompt":
    "يرجى تقديم سبب لرفض طلب التحقق هذا.",
  "admin.verification.confirmRejection": "تأكيد الرفض",
  "admin.verification.typeLabel": "النوع:",
  "admin.verification.allTypes": "كل أنواع التحقق",
  "admin.verification.statusFilter": "حالة التحقق",
  "admin.verification.empty": "لا توجد طلبات بهذه الحالة.",
  "admin.verification.statusUpdated": "تم تحديث الطلب: {status}.",
  "admin.verification.identityApprovalRequired":
    "اعتمد التحقق من هوية مزوّد الخدمة أولًا.",

  "admin.provider.newTitle": "مزوّد خدمة جديد",
  "admin.provider.save": "حفظ الملف",
  "admin.provider.companyProfile": "ملف الشركة",
  "admin.provider.intro":
    "ستُعرض هذه المعلومات للجميع. تأكد من أن التفاصيل تعكس الهوية المهنية للمؤسسة.",
  "admin.provider.generalIdentity": "الهوية العامة",
  "admin.provider.organizationName": "اسم المؤسسة",
  "admin.provider.namePlaceholder": "أدخل الاسم…",
  "admin.provider.tagline": "عبارة تعريفية قصيرة",
  "admin.provider.taglinePlaceholder": "صف المهمة بإيجاز…",
  "admin.provider.description": "الوصف الكامل",
  "admin.provider.descriptionPlaceholder": "احكِ قصة الشركة…",
  "admin.provider.contactDetails": "بيانات التواصل",
  "admin.provider.security": "الأمان",
  "admin.provider.disclaimer":
    "بحفظ هذا الملف، تمنح المؤسسة حق الوصول إلى لوحة تحكم مزوّد الخدمة. تأكد من أمان جميع بيانات الدخول.",
  "admin.provider.created": "تم إنشاء مزوّد الخدمة بنجاح.",
  "admin.provider.validation.name": "أدخل اسم المؤسسة بحد أدنى 3 أحرف.",
  "admin.provider.validation.email": "أدخل بريدًا إلكترونيًا صالحًا.",
  "admin.provider.validation.passwordLength":
    "يجب ألا تقل كلمة المرور عن 8 أحرف.",
  "admin.provider.validation.passwordStrength":
    "تحتاج كلمة المرور إلى أحرف كبيرة وصغيرة ورقم ورمز.",

  "admin.profile.avatarAlt": "صورة الملف الشخصي",
  "admin.profile.details": "تفاصيل الملف الشخصي",
  "admin.profile.dob": "تاريخ الميلاد",
  "admin.profile.changeAvatar": "تغيير صورة الملف",
  "admin.profile.imageUpdated": "تم تحديث صورة الملف.",
  "admin.profile.imageUploadError": "تعذّر رفع صورة الملف.",
  "admin.profile.imageTypeError": "اختر ملف صورة.",
  "admin.profile.imageSizeError": "يجب ألا يزيد حجم الصورة عن 5 ميغابايت.",

  "admin.withdrawals.title": "عمليات السحب",
  "admin.withdrawals.subtitle":
    "راجع طلبات سحب المزوّدين وسجّل المدفوعات في وضع الاختبار",
  "admin.withdrawals.loading": "جارٍ تحميل عمليات السحب…",
  "admin.withdrawals.empty": "لا توجد عمليات سحب في هذا العرض",
  "admin.withdrawals.emptyHint":
    "ستظهر طلبات المزوّدين هنا عندما يسحبون الأرصدة المتاحة.",
  "admin.withdrawals.tableHint":
    "وافق على الطلب قبل دفعه. سجّل مرجع الدفع التجريبي من Stripe عند وضع علامة مدفوع.",
  "admin.withdrawals.provider": "المزوّد",
  "admin.withdrawals.approve": "موافقة",
  "admin.withdrawals.markPaid": "وضع علامة مدفوع",
  "admin.withdrawals.reject": "رفض",
  "admin.withdrawals.approveTitle": "الموافقة على السحب",
  "admin.withdrawals.payTitle": "وضع علامة مدفوع على السحب",
  "admin.withdrawals.rejectTitle": "رفض السحب",
  "admin.withdrawals.referenceLabel": "مرجع الدفع التجريبي من Stripe",
  "admin.withdrawals.referencePlaceholder": "مثال: po_test_…",
  "admin.withdrawals.note": "ملاحظة الإدارة",
  "admin.withdrawals.notePlaceholder":
    "أضف سياقًا للمزوّد أو فريق المالية…",
  "admin.withdrawals.approved": "تمت الموافقة على السحب.",
  "admin.withdrawals.paid": "تم وضع علامة مدفوع على السحب.",
  "admin.withdrawals.rejected": "تم رفض السحب.",
  "admin.withdrawals.actionError": "تعذّر تحديث طلب السحب.",
  "admin.withdrawals.filter.all": "الكل",
  "admin.withdrawals.filter.requested": "مطلوب",
  "admin.withdrawals.filter.processing": "قيد المعالجة",
  "admin.withdrawals.filter.paid": "مدفوع",
  "admin.withdrawals.filter.failed": "فشل",
  "admin.withdrawals.filter.cancelled": "ملغى",

  "admin.disputes.title": "النزاعات",
  "admin.disputes.subtitle":
    "راجع مطالبات المشترين وجمّد الضمان وقرّر بالاسترداد أو الإفراج",
  "admin.disputes.empty": "لا توجد نزاعات في هذا العرض",
  "admin.disputes.emptyHint":
    "ستظهر هنا النزاعات التي يفتحها العملاء للمراجعة.",
  "admin.disputes.orderLine": "الطلب #{order} · فُتح {date}",
  "admin.disputes.providerResponse": "رد المزوّد",
  "admin.disputes.note": "ملاحظة داخلية",
  "admin.disputes.notePlaceholder":
    "اشرح القرار لسجل التدقيق وللمزوّد…",
  "admin.disputes.markInReview": "وضع قيد المراجعة",
  "admin.disputes.resolve": "حل النزاع",
  "admin.disputes.resolveTitle": "حل النزاع",
  "admin.disputes.resolveWarning":
    "فوز المشتري يُصدر استردادًا عبر Stripe ويلغي دفع المزوّد. فوز المزوّد يُفرج عن الضمان.",
  "admin.disputes.resolution": "القرار",
  "admin.disputes.buyerWon": "فوز المشتري — استرداد للمشتري",
  "admin.disputes.providerWon": "فوز المزوّد — الإفراج عن الضمان",
  "admin.disputes.providerWonNeedsDelivery":
    "الطلب ليس في انتظار الإنجاز. يجب أن يسلّم المزوّد أولاً قبل الإفراج عن الضمان.",
  "admin.disputes.refundedOrderHint":
    "تم استرداد هذا الطلب بالفعل. أغلق النزاع كملغى أو سجّل تسوية يدوية.",
  "admin.disputes.notRefundableHint":
    "لا توجد دفعة اختبار حقيقية من Stripe مرتبطة بهذا الطلب. استرد المبلغ يدويًا قبل إغلاق النزاع.",
  "admin.disputes.cancelled": "ملغى — إبقاء الطلب كما هو",
  "admin.disputes.confirmResolve": "تأكيد القرار",
  "admin.disputes.reviewing": "تم وضع النزاع قيد المراجعة.",
  "admin.disputes.actionError": "تعذّر تحديث النزاع.",
  "admin.disputes.resolved": "تم حل النزاع.",
  "admin.disputes.refundCreated": "تم حل النزاع وإنشاء الاسترداد {id}.",
  "admin.disputes.resolvedWithWarning":
    "تم حل النزاع، لكن استرداد Stripe يحتاج إلى مراجعة: {warning}",
  "admin.disputes.tab.all": "الكل",
  "admin.disputes.tab.open": "مفتوح",
  "admin.disputes.tab.in_review": "قيد المراجعة",
  "admin.disputes.tab.resolved": "محلول",
  "admin.verification.type.badge": "شارة",
  "admin.docs.eyebrow": "مسؤول أعلى",
  "admin.docs.title": "عمليات الإدارة",
  "admin.docs.summary":
    "كل قرار تمنحك هذه اللوحة إياه، مكتوبًا كدليل تشغيل: ماذا تفتح، وماذا تتحقق، وما الذي يتغيّر عند الضغط على الزر.",
  "admin.docs.scope": "إجراءات لوحة التحكم",
  "admin.docs.group.start": "ابدأ من هنا",
  "admin.docs.group.people": "الأشخاص",
  "admin.docs.group.marketplace": "السوق",
  "admin.docs.group.money": "المال",

  "admin.docs.overview.title": "ابدأ من النظرة العامة",
  "admin.docs.overview.summary":
    "تعرض الصفحة الرئيسية ما يحتاج إلى قرار قبل فتح أي تبويب آخر.",
  "admin.docs.overview.s1Title": "اعمل على قائمة الموافقات.",
  "admin.docs.overview.s1Text":
    "تظهر موافقات الخدمات وطلبات التوثيق المعلّقة في لوحة الإجراءات. اختر واحدًا للانتقال مباشرة إلى قائمته.",
  "admin.docs.overview.s2Title": "اقرأ الأرقام الأربعة.",
  "admin.docs.overview.s2Text":
    "تعرض الخدمات والطلبات والمستخدمين ومالية المنصة أرقامًا مباشرة. كل بطاقة تفتح القسم الذي يقف خلفها.",
  "admin.docs.overview.s3Title": "أنهِ القائمة عند الصفر.",
  "admin.docs.overview.s3Text":
    "عندما تظهر «كل شيء منجز» فلا شيء ينتظر قرارًا إداريًا. توجد عمليات السحب والنزاعات في آخر مجموعة في الشريط الجانبي.",
  "admin.docs.overview.s4Title": "افتح قائمة الحساب من صورتك الرمزية.",
  "admin.docs.overview.s4Text":
    "اختر الصورة الرمزية في الشريط العلوي للوحة التحكم أو في ترويسة الموقع الرئيسي لفتح قائمة الحساب نفسها لجميع الأدوار. تضم روابط الملف الشخصي ولوحة التحكم والرئيسية، وخيار تسجيل الخروج.",
  "admin.docs.overview.note":
    "يجمع الجرس في الأعلى روابط الموافقات نفسها، لذا يمكنك البدء من إشعار.",

  "admin.docs.users.title": "ابحث عن حساب ووثّقه",
  "admin.docs.users.summary":
    "ابحث في السجل، وضيِّق النتائج بحسب حالة التوثيق، وتأكد من صاحب الحساب.",
  "admin.docs.users.s1Title": "ابحث قبل أن تتصرف.",
  "admin.docs.users.s1Text":
    "أدخل اسمًا أو بريدًا إلكترونيًا في البحث عن المستخدمين، ثم ضيّق القائمة عبر كل المستخدمين أو غير موثّق أو موثّق.",
  "admin.docs.users.s2Title": "اقرأ الصف كاملًا.",
  "admin.docs.users.s2Text":
    "تظهر الهوية ونوع مزوّد الخدمة وبيانات التواصل وتاريخ الانضمام وحالة التوثيق في صف واحد. حسابات مزوّدي الخدمة موسومة بمستقل أو شركة أو مدرسة؛ «عرض» يفتح تفاصيل الحساب الكاملة مع الدور ونوع المزوّد ورقم الهاتف وحالة التوثيق.",
  "admin.docs.users.s3Title": "وثّق الحساب.",
  "admin.docs.users.s3Text":
    "اختر «توثيق» في صف غير موثّق. يُطبَّق التحقق فورًا، لذا تأكد من اختيار الشخص الصحيح.",
  "admin.docs.users.s4Title": "أنشئ حساب مشرف.",
  "admin.docs.users.s4Text":
    "يمكن للمشرفين العامين فتح «إنشاء مشرف جديد» وإدخال الاسم والبريد ورقم الهاتف الاختياري وكلمة مرور قوية. يتلقى المشرف الجديد رسالة تحقق؛ ولا يستطيع المشرف العادي إنشاء حسابات مشرفين.",
  "admin.docs.users.note":
    "هذا يضع علامة توثيق على الحساب. تُراجع مستندات مزوّدي الخدمة بشكل منفصل ضمن طلبات التوثيق.",

  "admin.docs.providers.title": "أنشئ مزوّد خدمة",
  "admin.docs.providers.summary":
    "جهّز المؤسسة وأول تسجيل دخول لها، ثم سلّم بيانات الدخول.",
  "admin.docs.providers.s1Title": "افتح النموذج.",
  "admin.docs.providers.s1Text":
    "من الشريط الجانبي، افتح مزوّدو الخدمة ثم مزوّد خدمة جديد.",
  "admin.docs.providers.s2Title": "صِف المؤسسة.",
  "admin.docs.providers.s2Text":
    "أضف اسم المؤسسة وشعارًا قصيرًا والوصف الكامل الذي سيظهر في الملف العام.",
  "admin.docs.providers.s3Title": "أضف أول تسجيل دخول.",
  "admin.docs.providers.s3Text":
    "أدخل بريد التواصل ورقم الهاتف وكلمة مرور لتسجيل دخول المزوّد الأول.",
  "admin.docs.providers.s4Title": "احفظ وسلّم.",
  "admin.docs.providers.s4Text":
    "اختر «حفظ الملف». يمكن للحساب الجديد تسجيل الدخول إلى لوحة المزوّد بهذه البيانات.",
  "admin.docs.providers.note":
    "يفتح النموذج فارغًا. تتيح قائمة مزوّدي الخدمة البحث والتصفية حسب حالة التوثيق وفتح الملف العام أو حذف مزوّد. عند فتح ملف مزوّد وأنت مسجل كمشرف أو مشرف أعلى تظهر معلومات التواصل الخاصة به: البريد الإلكتروني ورقم الهاتف، ولا يراها الزوار أو العملاء.",

  "admin.docs.verification.title": "راجع طلبات التوثيق",
  "admin.docs.verification.summary":
    "افحص المستندات خلف طلبات الهوية والفئة والشارات، ثم سجّل القرار.",
  "admin.docs.verification.s1Title": "صفِّ القائمة.",
  "admin.docs.verification.s1Text":
    "افتح طلبات التوثيق واستخدم تبويبات الحالة — يفتح «قيد الانتظار» أولًا — للتنقل بين قيد الانتظار ومعتمد وطلبت الإدارة تغييرات ومرفوض. اختر نوع التوثيق (هوية أو فئة أو شارة قديمة) لتضييق القائمة.",
  "admin.docs.verification.s2Title": "افتح كل مرفق.",
  "admin.docs.verification.s2Text":
    "يعرض عمود الطلب الحساب الذي قدّم الطلب، ويفتح «عرض الملف الشخصي» الصفحة العامة للمزوّد. اختر مرفقًا لتنزيله، ثم اعتمد فقط ما تراه ويمكن ربطه بالمزوّد.",
  "admin.docs.verification.s3Title": "قرّر أو اطلب تغييرات.",
  "admin.docs.verification.s3Text":
    "الاعتماد يقبل الطلب. الرفض يتطلب سببًا. «ترك ملاحظة» يضبط الحالة إلى «طُلب تغيير إداري» ليعيد المزوّد الإرسال. لا يمكن اعتماد طلب فئة إلا بعد اعتماد التحقق من هوية مزوّد الخدمة؛ ويبقى زر الاعتماد معطّلًا مع توضيح ذلك حتى ذلك الحين. كل قرار يرسل إشعارًا داخل التطبيق وبريدًا إلكترونيًا إلى مقدّم الطلب يحتوي الحالة وملاحظتك.",
  "admin.docs.verification.note":
    "اكتب الملاحظات ليقرأها المزوّد: يظهر القرار والملاحظة في مركز التوثيق لديه وفي البريد الإلكتروني والإشعار داخل التطبيق الذي يستلمه.",

  "admin.docs.services.title": "اعتمد خدمة أو ارفضها",
  "admin.docs.services.summary":
    "تمر كل خدمة يقدّمها المزوّد عبر هذه القائمة قبل أن تظهر للعملاء. يعرض ملف الإدارة أيضًا مقاييس التقييمات وسجل النزاعات.",
  "admin.docs.services.s1Title": "اعثر على الخدمة.",
  "admin.docs.services.s1Text":
    "صفِّ «الخدمة» بحسب قيد الانتظار أو ابحث بالعنوان إذا طالت القائمة.",
  "admin.docs.services.s2Title": "راجع قبل القرار.",
  "admin.docs.services.s2Text":
    "اختر «عرض» لفتح ملف الإدارة مع المزوّد والسعر والوصف والوسائط. يفتح اسم المزوّد ملفه العام في تبويب جديد. يمكنك الاعتماد أو الرفض أو الإيقاف المؤقت أو الاستئناف أو الاستعادة من لوحة المراجعة في تلك الصفحة أو من إجراءات القائمة.",
  "admin.docs.services.s3Title": "اعتمدها.",
  "admin.docs.services.s3Text":
    "اختر «اعتماد» ثم «تأكيد الاعتماد». لا تظهر الخدمة للعملاء إلا إذا كانت تحتوي على صورة غلاف وعنوان ووصف واضحين بلا نص بديل؛ وإلا يُرفض الاعتماد ويوضح الحوار ما يجب على المزوّد إصلاحه.",
  "admin.docs.services.s4Title": "أو ارفضها بسبب.",
  "admin.docs.services.s4Text":
    "اختر «رفض» واكتب ما يجب على المزوّد إصلاحه. يبقى السبب في السجل للمراجعة التالية.",
  "admin.docs.services.s5Title": "إيقاف مؤقت أو استئناف أو استعادة.",
  "admin.docs.services.s5Text":
    "الإيقاف المؤقت يخفي الخدمة المعتمدة عن العملاء دون حذفها، والاستئناف يعيدها للنشر. يمكن استعادة الخدمات المؤرشفة من قائمة الإجراءات نفسها.",
  "admin.docs.services.s6Title": "اقرأ مؤشرات التقييم قبل القرار.",
  "admin.docs.services.s6Text":
    "تعرض «مقاييس التقييمات وسجل النزاعات» التقييمات التراكمية لهذه الخدمة مع اختيار 30 يومًا / 90 يومًا / 12 شهرًا / كل الفترات، وتقييمات المزوّد حسب الفئة مع تمييز الفئة الحالية، وإجمالي التقييمات في جميع الفئات، والخدمات المعتمدة، وعدد النزاعات، وأحدث سجلات النزاعات. الخدمات قيد الانتظار لا تعرض عدد التقييمات في مقاييس الخدمة؛ والخدمة قيد الانتظار دون تقييمات تعرض جدولًا زمنيًا فارغًا للتقييمات بدل 0 تقييم.",
  "admin.docs.services.note":
    "المسودات ليست في قائمة الاعتماد؛ الخدمات المرسلة فقط تنتظر القرار.",

  "admin.docs.orders.title": "افحص طلبًا",
  "admin.docs.orders.summary":
    "يعرض جدول الطلبات ما تم شراؤه ومن اشتراه وإلى أي مسار ينتمي.",
  "admin.docs.orders.s1Title": "رتّب الجدول.",
  "admin.docs.orders.s1Text":
    "اختر عنوان عمود للترتيب. يعرض الصف الخدمة والمشتري والمزوّد والمبلغ والحالة وموعد الطلب ما دام العمل جاريًا.",
  "admin.docs.orders.s2Title": "افتح السياق.",
  "admin.docs.orders.s2Text":
    "استخدم قائمة الصف لفتح «عرض الخدمة» أو «عرض الجدول الزمني» في تبويب جديد.",
  "admin.docs.orders.s3Title": "حرّك المال في مكان آخر.",
  "admin.docs.orders.s3Text":
    "تُقرَّر المبالغ المستردة والضمان في النزاعات. وتُعالَج مدفوعات المزوّدين في عمليات السحب.",
  "admin.docs.orders.s4Title": "صفِّ القائمة.",
  "admin.docs.orders.s4Text": "ضيّق الجدول حسب الحالة أو نوع الطلب أو المتنازع عليه فقط، أو افتح عرض سجل الطلب من بطاقة نزاع لتحميل ذلك الطلب وحده. تعرض الجداول الزمنية عرض الجدول الزمني بجانب عرض الخدمة؛ أما الطلبات لمرة واحدة فتفتح الخدمة فقط.",
  "admin.docs.events.title": "انشر فعالية للمنصة",
  "admin.docs.events.summary":
    "الفعاليات جلسات مجانية مسجّلة تظهر للعملاء والمزوّدين.",
  "admin.docs.events.s1Title": "أنشئ الجلسة.",
  "admin.docs.events.s1Text":
    "اختر إنشاء فعالية وأضف عنوانًا حتى 80 حرفًا ووصفًا لا يقل عن 100 حرف.",
  "admin.docs.events.s2Title": "حدّد الجدول.",
  "admin.docs.events.s2Text":
    "اختر التاريخ ووقت البدء والانتهاء والمنطقة الزمنية بنظام IANA وموعد إغلاق التسجيل. يجب أن يقع البدء والانتهاء في اليوم نفسه وأن يكون وقت الانتهاء بعد وقت البدء، حتى لا تمتد الجلسة إلى ما بعد منتصف الليل. يجب أن يكون الموعد في يوم الفعالية أو قبله، ويُغلق التسجيل عند الساعة 23:59 في المنطقة الزمنية للفعالية.",
  "admin.docs.events.s3Title": "أضف الغرفة.",
  "admin.docs.events.s3Text":
    "ألصق رابط الجلسة وحدد سعة المشاركين (1–500) وأضف اختياريًا صورة للفعالية (JPG أو PNG أو WebP، بحد أقصى 5 ميغابايت) وملاحظات للحضور. يمكن ترك الحقول الاختيارية فارغة.",
  "admin.docs.events.s4Title": "انشر وأدر.",
  "admin.docs.events.s4Text":
    "القائمة مقسّمة إلى صفحات ويمكن البحث فيها بالعنوان أو الوصف؛ وتعرض تبويبات الحالة الإجماليات من الخادم. افتح عرض لرؤية التسجيلات والإشراف على التعليقات أو تأكيد تغيير الحالة.",
  "admin.docs.events.s5Title": "انشر التسجيل.",
  "admin.docs.events.s5Text":
    "عند تعديل فعالية وإضافة رابط تسجيل أو تغييره يُنشر التسجيل ويُرسل بريد إلكتروني للمسجّلين المؤكدين. تغيير الجدول أو الرابط يرسل التفاصيل المحدثة، والإلغاء يرسل إشعارًا بالبريد. تُرسل التذكيرات قبل 24 ساعة وقبل ساعة من البدء.",
  "admin.docs.events.note":
    "تغييرات الحالة (إكمال، إلغاء، أرشفة، إعادة تنشيط) تطلب تأكيدًا أولًا. يمكن للمشرفين عرض التسجيلات وإلغاء مقعد وتصدير CSV من عرض. يتوقف التسجيل عند بلوغ 500 مسجّل، حتى في الفعاليات الأقدم ذات السعة المخزّنة الأعلى. السعر ثابت FREE — €0.00.",

  "admin.docs.disputes.title": "حلّ نزاعًا",
  "admin.docs.disputes.summary":
    "يجمّد النزاع ضمان الطلب حتى تسجّل قرارًا وسببه.",
  "admin.docs.disputes.s1Title": "اقرأ الشكوى.",
  "admin.docs.disputes.s1Text": "افتح النزاعات وراجع المطالبة: السبب المترجم ووصف العميل ومرفقاته ورد المزوّد ومرفقاته وسجل القضية الكامل ومبلغ الطلب وتوزيع البطاقة ورصيد الحساب وسجل إلغاءات المزوّد ومهلة الرد. استخدم عرض سجل الطلب لفتح قائمة الطلبات المفلترة.",
  "admin.docs.disputes.s2Title": "ضع علامة قيد المراجعة.",
  "admin.docs.disputes.s2Text":
    "اختر «وضع قيد المراجعة» عند بدء التحقيق ليرى الفريق أن الشكوى قيد المعالجة.",
  "admin.docs.disputes.s3Title": "اختر النتيجة.",
  "admin.docs.disputes.s3Text": "فوز المشتري يسترد المبلغ المدفوع المتبقي (البطاقة أولًا ثم رصيد الحساب) ويغلق الطلب، بما في ذلك الطلبات الممولة بالرصيد. فوز المزوّد يفرج عن المبلغ المحتجز ويتطلب طلبًا بانتظار الإكمال. الاسترداد الجزئي يسترد المبلغ الذي تدخله ويفرج عن المتبقي كمستحق مخفّض. ملغى يرفض النزاع ويترك الطلب دون تغيير، لذا يمكن أن يُفرج تلقائيًا عن طلب بانتظار الإكمال بعد فترة مراجعته.",
  "admin.docs.disputes.s4Title": "سجّل السبب.",
  "admin.docs.disputes.s4Text": "أضف ملاحظة داخلية وأكّد. فوز المشتري متاح عندما يتبقى مبلغ قابل للاسترداد، بما في ذلك المدفوعات برصيد الحساب؛ يتطلب الاسترداد الجزئي طلبًا بانتظار الإكمال ومبلغًا أقل من الإجمالي المدفوع المتبقي؛ ويتطلب فوز المزوّد طلبًا بانتظار الإكمال. إذا فشل الإفراج عن المبلغ المحتجز عند فوز المزوّد، يعود النزاع إلى المراجعة دون عرض نص الخطأ الداخلي لأي طرف.",
  "admin.docs.disputes.note": "لا يمكن التراجع عن الاسترداد أو الإفراج من هذه الشاشة؛ راجع التحذير وشرح النتيجة في النافذة قبل التأكيد. تعود المبالغ إلى البطاقة حيثما أمكن، ولا تُضاف إلى رصيد الحساب إلا إذا تعذر إتمام استرداد البطاقة.",
  "admin.docs.withdrawals.title": "ادفع لمزوّد",
  "admin.docs.withdrawals.summary":
    "تُعتمد طلبات السحب أولًا ثم تُعلَّم كمدفوعة مع تسجيل مرجع التحويل.",
  "admin.docs.withdrawals.s1Title": "صفِّ الطلبات.",
  "admin.docs.withdrawals.s1Text":
    "افتح عمليات السحب وصفِّ «مطلوب» لرؤية ما ينتظر.",
  "admin.docs.withdrawals.s2Title": "اعتمد أولًا.",
  "admin.docs.withdrawals.s2Text":
    "اختر «اعتماد» وأضف ملاحظة اختيارية. ينتقل الطلب إلى «قيد المعالجة».",
  "admin.docs.withdrawals.s3Title": "علّمه كمدفوع.",
  "admin.docs.withdrawals.s3Text":
    "اختر «تعليم كمدفوع»، وأدخل مرجع دفع Stripe التجريبي وأكّد.",
  "admin.docs.withdrawals.s4Title": "ارفض بسبب.",
  "admin.docs.withdrawals.s4Text":
    "إذا تعذر الدفع، اختر «رفض» واشرح السبب ليعرف المزوّد ما يجب تغييره.",
  "admin.docs.withdrawals.note":
    "الاعتماد لا ينقل المال. «تعليم كمدفوع» هو الخطوة التي تسجّل الدفع.",

  "admin.docs.changelog.title": "اقرأ سجل التغييرات",
  "admin.docs.changelog.summary":
    "تسجّل صفحة سجل التغييرات كل إصدار للمنصة بلغة واضحة، مع روابط للصفحات والأدوار والكود المتأثر.",
  "admin.docs.changelog.s1Title": "افتح سجل التغييرات.",
  "admin.docs.changelog.s1Text":
    "اختر سجل التغييرات من الشريط الجانبي. تظهر الإصدارات من الأحدث إلى الأقدم مع التاريخ والنوع وملخص قصير والتغييرات المحددة في كل إصدار. استخدم مرشحات النوع لعرض كل التغييرات أو ميزة جديدة أو إصلاح أو تحسين أو صيانة.",
  "admin.docs.changelog.s2Title": "انتقل من التغيير إلى صفحاته.",
  "admin.docs.changelog.s2Text":
    "يربط «أين تجده» بلوحات التحكم أو الصفحات العامة المتأثرة بالإصدار؛ أما أنماط المسارات ذات المعاملات فتفتح من سجل محدد. يذكر «من يتأثر به» الأدوار المعنية، ويربط أسفل البطاقة المؤلفين والالتزام على GitHub وملفات المصدر.",
  "admin.docs.changelog.s3Title": "تحقق من الإصدار المباشر.",
  "admin.docs.changelog.s3Text":
    "تعرض البطاقة في الأعلى الالتزام ووقت النشر للإصدار العامل حاليًا عندما يوفرهما الخادم، مع روابط للالتزام والمستودع على GitHub. وإذا لم تتوفر بيانات النشر في البيئة، توضّح البطاقة ذلك.",
  "admin.docs.changelog.note":
    "الصفحة ظاهرة للمشرفين والمشرفين العامين فقط. يجب أن يضيف كل دفع إلى main إدخالًا إلى سجل التغييرات قبل نشر بيئة الاختبار أو الإنتاج؛ وتمنع بوّابة CI النشر إذا كان الإدخال مفقودًا.",

  "admin.changelog.eyebrow": "سجل التغييرات",
  "admin.changelog.title": "كل تغيير في المنصة بلغة واضحة",
  "admin.changelog.summary":
    "ما الذي تم إصداره، ومن يتأثر به، وأين تجده. يُضاف كل إصدار يصل إلى main هنا قبل نشره.",
  "admin.changelog.releaseCount": "عدد الإصدارات: {count}",
  "admin.changelog.liveRelease": "الإصدار المباشر",
  "admin.changelog.deployedAt": "نُشر في {date}",
  "admin.changelog.deploymentUnknown": "بيانات النشر غير متاحة في هذه البيئة.",
  "admin.changelog.repoLink": "فتح المستودع",
  "admin.changelog.externalHint": "يفتح في تبويب جديد",
  "admin.changelog.loading": "جارٍ تحميل تغييرات المنصة…",
  "admin.changelog.errorTitle": "تعذر تحميل التغييرات",
  "admin.changelog.errorBody":
    "سجل التغييرات غير متاح الآن. تحقق من اتصالك وحاول مرة أخرى.",
  "admin.changelog.emptyTitle": "لم تُسجَّل تغييرات بعد",
  "admin.changelog.emptyBody":
    "ستظهر إصدارات المنصة الجديدة هنا بعد توثيقها ونشرها.",
  "admin.changelog.emptyFilteredTitle": "لا توجد تغييرات تطابق هذا المرشح",
  "admin.changelog.emptyFilteredBody":
    "اختر نوع تغيير آخر لرؤية إصدارات إضافية.",
  "admin.changelog.showAll": "عرض كل الإصدارات",
  "admin.changelog.all": "كل التغييرات",
  "admin.changelog.filterLabel": "تصفية حسب نوع التغيير",
  "admin.changelog.resultCount": "عرض {shown} من {total} إصدار",
  "admin.changelog.highlights": "ما الذي تغيّر",
  "admin.changelog.where": "أين تجده",
  "admin.changelog.actors": "من يتأثر به",
  "admin.changelog.shippedBy": "نشره",
  "admin.changelog.sources": "الكود والمصادر",
  "admin.changelog.commit": "الالتزام {sha}",
  "admin.changelog.latest": "أحدث إصدار",
  "admin.changelog.type.feature": "ميزة جديدة",
  "admin.changelog.type.fix": "إصلاح",
  "admin.changelog.type.improvement": "تحسين",
  "admin.changelog.type.maintenance": "صيانة",
  "admin.changelog.actor.admin": "المشرفون",
  "admin.changelog.actor.super_admin": "المشرفون العامون",
  "admin.changelog.actor.client": "العملاء",
  "admin.changelog.actor.service_provider": "مزوّدو الخدمة",
  "admin.changelog.actor.service_provider_root": "مالكو مزوّدي الخدمة",
  "admin.changelog.actor.service_provider_rep": "فريق مزوّد الخدمة",
  "admin.changelog.actor.guest": "الزوار",

  // Events unification and lifecycle
  "admin.events.validation.endTime": "يجب أن يكون وقت الانتهاء بعد وقت البدء وألا يتجاوز منتصف الليل.",
  "admin.events.validation.datePast": "اختر تاريخ اليوم أو تاريخًا لاحقًا لفعالية جديدة.",
  "admin.events.statusConfirmTitle": "{action}؟",
  "admin.events.statusConfirmAction": "تأكيد",
  "admin.events.statusConfirmCancelBody": "إلغاء {title}؟ ستختفي من القوائم العامة وسيُبلّغ المسجّلون المؤكدون بالبريد الإلكتروني.",
  "admin.events.statusConfirmArchiveBody": "أرشفة {title}؟ ستصبح للقراءة فقط.",
  "admin.events.statusConfirmCompleteBody": "وضع {title} كمكتملة؟ سيُغلق التسجيل ويمكنك نشر التسجيل بعد ذلك.",
  "admin.events.statusConfirmActivateBody": "إعادة تنشيط {title}؟ ستصبح نشطة ومرئية للعموم إذا كان موعدها قادمًا.",
  "admin.events.stats.completedSessions": "الجلسات المكتملة",
  "admin.events.searchLabel": "البحث في الفعاليات",
  "admin.events.searchPlaceholder": "ابحث بالعنوان أو الوصف",
  "admin.events.recordingAvailableBadge": "التسجيل متاح",
  "admin.events.recordingPendingBadge": "التسجيل معلّق",
  "admin.events.recordingMissing": "لا يوجد رابط تسجيل لهذه الفعالية المكتملة بعد. أضفه من تعديل.",
  "admin.events.openRecording": "افتح التسجيل",
  "admin.events.viewPublicPage": "عرض الصفحة العامة",
  "admin.events.fields.endTime": "وقت الانتهاء",
  "admin.events.registrations.title": "التسجيلات",
  "admin.events.registrations.exportCsv": "تصدير CSV",
  "admin.events.registrations.searchLabel": "البحث في التسجيلات",
  "admin.events.registrations.searchPlaceholder": "ابحث بالاسم أو البريد أو المهنة",
  "admin.events.registrations.statusAll": "الكل",
  "admin.events.registrations.statusConfirmed": "مؤكد",
  "admin.events.registrations.statusCancelled": "ملغى",
  "admin.events.registrations.loading": "جارٍ تحميل التسجيلات…",
  "admin.events.registrations.empty": "لا توجد تسجيلات بعد.",
  "admin.events.registrations.colName": "الاسم",
  "admin.events.registrations.colEmail": "البريد الإلكتروني",
  "admin.events.registrations.colProfession": "المهنة",
  "admin.events.registrations.colRegistered": "تاريخ التسجيل",
  "admin.events.registrations.colStatus": "الحالة",
  "admin.events.registrations.colAction": "الإجراء",
  "admin.events.registrations.cancelRegistration": "إلغاء التسجيل",
  "admin.events.registrations.confirmCancel": "تأكيد الإلغاء",
  "admin.events.registrations.cancelling": "جارٍ الإلغاء…",
  "admin.events.registrations.keep": "إبقاء",
  "admin.events.registrations.cancelledNotice": "أُلغي التسجيل وأصبح المقعد متاحًا مجددًا.",
  "admin.events.registrations.exported": "تم تصدير التسجيلات بصيغة CSV.",
  "admin.profile.title": "الملف الشخصي",
  "admin.profile.description": "بيانات حساب المشرف وصورة ملفك الشخصي.",
  "admin.profile.avatarAltNamed": "صورة ملف {name} الشخصي",
  "admin.profile.photoHint": "JPEG أو PNG أو WebP، بحد أقصى 5 ميغابايت.",
  "admin.profile.roleLabel": "الدور",
  "admin.profile.accountStatus": "حالة الحساب",
  "admin.profile.identityVerifiedBadge": "الهوية موثّقة",
  "admin.profile.memberSince": "عضو منذ",
  "admin.profile.notProvided": "غير متوفر",
  "admin.profile.managedNote": "يتم إدارة الاسم والبريد الإلكتروني وتاريخ الميلاد في سجل حسابك.",
  "admin.profile.loading": "جارٍ تحميل ملفك الشخصي…",
  "admin.profile.loadErrorTitle": "الملف الشخصي غير متاح",
  "admin.profile.loadError": "تعذّر تحميل ملفك الشخصي.",
  "admin.profile.noDataTitle": "لا توجد بيانات للملف الشخصي",
  "admin.profile.noDataBody": "تعذّر العثور على ملف المشرف. حدّث الصفحة أو سجّل الدخول مرة أخرى.",
  "admin.twoFactor.title": "المصادقة الثنائية",
  "admin.twoFactor.description": "احمِ حساب المشرف برمز من تطبيق المصادقة.",
  "admin.twoFactor.enabled": "مفعّلة",
  "admin.twoFactor.disabled": "متوقفة",
  "admin.twoFactor.loading": "جارٍ التحقق من حالة المصادقة الثنائية…",
  "admin.twoFactor.loadError": "تعذّر تحديث المصادقة الثنائية. حاول مرة أخرى.",
  "admin.twoFactor.intro": "عند تفعيل المصادقة الثنائية، يطلب تسجيل الدخول بكلمة المرور رمزًا من 6 أرقام من تطبيق المصادقة.",
  "admin.twoFactor.setup": "إعداد تطبيق المصادقة",
  "admin.twoFactor.setupTitle": "أضف هذا الحساب إلى تطبيق المصادقة",
  "admin.twoFactor.secretLabel": "مفتاح الإعداد",
  "admin.twoFactor.otpauthLabel": "رابط الإعداد",
  "admin.twoFactor.copy": "نسخ",
  "admin.twoFactor.copied": "تم النسخ",
  "admin.twoFactor.copyFailed": "تعذّر النسخ. حدّد القيمة وانسخها يدويًا.",
  "admin.twoFactor.codeLabel": "رمز من 6 أرقام",
  "admin.twoFactor.codeHintSetup": "أدخل الرمز الظاهر في تطبيق المصادقة لإكمال الإعداد.",
  "admin.twoFactor.codeHintDisable": "أدخل رمزًا حاليًا من 6 أرقام أو أحد رموز الاسترداد.",
  "admin.twoFactor.codeInvalid": "أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة.",
  "admin.twoFactor.recoveryCodeInvalid": "أدخل الرمز المكوّن من 6 أرقام أو رمز استرداد مثل ABCDE-12345.",
  "admin.twoFactor.verifyEnable": "تحقّق وفعّل",
  "admin.twoFactor.enabledNotice": "المصادقة الثنائية مفعّلة.",
  "admin.twoFactor.recoveryTitle": "احفظ رموز الاسترداد",
  "admin.twoFactor.recoveryHint": "تظهر هذه الرموز مرة واحدة فقط. احفظها في مكان آمن؛ يمكن استخدام كل رمز مرة واحدة إذا فقدت الوصول إلى تطبيق المصادقة.",
  "admin.twoFactor.copyCodes": "نسخ الرموز",
  "admin.twoFactor.codesSaved": "حفظت هذه الرموز",
  "admin.twoFactor.disableOpen": "تعطيل المصادقة الثنائية",
  "admin.twoFactor.disableConfirm": "تعطيل المصادقة الثنائية",
  "admin.twoFactor.disabledNotice": "المصادقة الثنائية متوقفة.",
  "admin.twoFactor.enabledDetail": "يطلب تسجيل الدخول رمزًا بعد كلمة المرور. تعمل كل من رموز الاسترداد مرة واحدة إذا فقدت تطبيق المصادقة.",
  "admin.docs.profile.title": "راجع ملفك الشخصي كمشرف",
  "admin.docs.profile.summary": "يعرض ملفك بيانات حساب المشرف والصورة وإعدادات الأمان المستخدمة في لوحة التحكم.",
  "admin.docs.profile.s1Title": "غيّر صورة الملف الشخصي.",
  "admin.docs.profile.s1Text": "افتح الملف الشخصي واختر تغيير صورة الملف. اختر صورة JPEG أو PNG أو WebP بحجم لا يتجاوز 5 ميغابايت؛ ستظهر الصورة الجديدة فورًا في شريط لوحة التحكم.",
  "admin.docs.profile.s2Title": "تحقّق من بيانات حسابك.",
  "admin.docs.profile.s2Text": "يظهر الاسم الأول واسم العائلة والبريد الإلكتروني وتاريخ الميلاد والدور وتاريخ العضوية للقراءة فقط. تظهر حالة الحساب والتحقق من الهوية كشارات نصية، وليس باللون وحده.",
  "admin.docs.profile.s3Title": "اعرف أين تُعدّل بيانات الحساب.",
  "admin.docs.profile.s3Text": "يُدار الاسم والبريد الإلكتروني وتاريخ الميلاد في سجل حسابك؛ لا تحتوي هذه الصفحة على محرر ذاتي. استخدم الإبلاغ عن مشكلة إذا كان هناك خطأ.",
  "admin.docs.profile.s4Title": "فعّل المصادقة الثنائية.",
  "admin.docs.profile.s4Text": "في بطاقة المصادقة الثنائية اختر إعداد تطبيق المصادقة، ثم أضف مفتاح الإعداد أو الرابط إلى تطبيق المصادقة وأدخل الرمز المكوّن من 6 أرقام للتفعيل. احفظ رموز الاسترداد التي تظهر مرة واحدة. وللتعطيل أدخل رمزًا حاليًا أو رمز استرداد.",
  "admin.docs.profile.note": "يرى المشرفون والمشرفون العامون صفحة الملف الشخصي نفسها. يعمل رفع الصورة وإعداد المصادقة الثنائية لكلا الدورين.",
  "admin.disputes.tab.cancelled": "ملغى",
  "admin.disputes.reopenedBadge": "أعيد فتحه",
  "admin.disputes.context.order": "الطلب",
  "admin.disputes.context.openOrder": "عرض سجل الطلب",
  "admin.disputes.context.service": "الخدمة",
  "admin.disputes.context.orderAmount": "مبلغ الطلب: {amount}",
  "admin.disputes.context.parties": "الأطراف",
  "admin.disputes.context.providerLine": "المزوّد: {provider}",
  "admin.disputes.context.providerUnknown": "المزوّد",
  "admin.disputes.context.payment": "الدفع والمبالغ المستردة",
  "admin.disputes.context.paid": "المدفوع: {amount}",
  "admin.disputes.context.cardPart": "البطاقة: {amount}",
  "admin.disputes.context.creditPart": "الرصيد: {amount}",
  "admin.disputes.context.remaining": "القابل للاسترداد: {amount}",
  "admin.disputes.context.providerCancellations": "إلغاءات المزوّد: {cancelled} من أصل {total} طلبات",
  "admin.disputes.context.responseDeadline": "مهلة رد المزوّد: {date}",
  "admin.disputes.partialAmountRequired": "أدخل مبلغ استرداد أكبر من صفر.",
  "admin.disputes.partialAmountRange": "يجب أن يكون الاسترداد الجزئي أقل من المبلغ المدفوع المتبقي ({amount}).",
  "admin.disputes.resolvedCreditFallback": "تم حل النزاع، لكن تعذر إتمام استرداد البطاقة؛ حصل العميل على رصيد حساب بدلًا من ذلك.",
  "admin.disputes.partialRefund": "استرداد جزئي — استرداد جزء والإفراج عن الباقي",
  "admin.disputes.partialAmountLabel": "مبلغ الاسترداد (EUR)",
  "admin.disputes.partialAmountHint": "يجب أن يكون أقل من المبلغ المدفوع المتبقي ({amount}).",
  "admin.disputes.buyerWonHint": "يسترد المبلغ المدفوع المتبقي للعميل (البطاقة أولًا ثم رصيد الحساب) ويغلق الطلب.",
  "admin.disputes.providerWonHint": "يفرج عن المبلغ المحتجز للمزوّد ويكمل الطلب.",
  "admin.disputes.partialRefundHint": "يسترد المبلغ الذي تدخله، ثم يفرج عن المتبقي من المبلغ المحتجز للمزوّد كمستحق مخفّض ويكمل الطلب.",
  "admin.disputes.cancelledHint": "يرفض النزاع ويترك الطلب دون تغيير. إذا كان الطلب بانتظار الإكمال، تظل فترة المراجعة الحالية والإفراج التلقائي عن المبلغ المحتجز ساريين.",
  "admin.disputes.autoReleaseNote": "في حال الرفض، تنتهي فترة مراجعة هذا الطلب في {date} ويمكن الإفراج عن المبلغ المحتجز تلقائيًا بعد ذلك.",
  "admin.disputes.refundedAmount": "المبلغ المسترد: {amount}",
};

export default messages;
