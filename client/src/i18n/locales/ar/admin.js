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
    "انشر جلسات المنصة وأشرف على كل جلسة يستضيفها المزوّد.",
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
    "يجب أن يكون رابط التسجيل رابط https:// صالحًا.",
  "admin.events.updated": "تم تحديث الفعالية.",
  "admin.events.published": "تم نشر الفعالية.",
  "admin.events.markedCancelled": "تم وضع الفعالية كملغاة.",
  "admin.events.markedArchived": "تم وضع الفعالية كمؤرشفة.",
  "admin.events.markedCompleted": "تم وضع الفعالية كمكتملة.",
  "admin.events.markedActive": "تم وضع الفعالية كنشطة.",
  "admin.events.stats.active": "الفعاليات النشطة",
  "admin.events.stats.activeHint": "التسجيل مفتوح",
  "admin.events.stats.registrations": "المقاعد المؤكدة",
  "admin.events.stats.registrationsHint": "التسجيلات الحالية عبر جميع الفعاليات",
  "admin.events.stats.needsAttention": "يحتاج انتباهًا",
  "admin.events.stats.needsAttentionHint":
    "فعالية نشطة ماضية أو تسجيل مفقود",
  "admin.events.stats.stripUpcoming": "القادمة: {count}",
  "admin.events.stats.stripRegistrations": "التسجيلات: {count}",
  "admin.events.stats.stripFillRate": "متوسط نسبة الامتلاء: {count}%",
  "admin.events.stats.stripRecordingsPending": "التسجيلات المعلّقة: {count}",
  "admin.events.count": "الفعاليات: {count}",
  "admin.events.cardSubtitle":
    "تُنشر فعاليات المنصة من قبل المشرفين. تُدار فعاليات المزوّدين من قبل مضيفها ما لم تتدخل.",
  "admin.events.loading": "جارٍ تحميل الفعاليات…",
  "admin.events.emptyTitle": "لا توجد فعاليات في هذا العرض",
  "admin.events.emptyText":
    "انشر جلسة مجانية لمزوّدي الخدمة والعملاء.",
  "admin.events.table.event": "الفعالية",
  "admin.events.table.host": "المضيف",
  "admin.events.table.caption": "قائمة الفعاليات",
  "admin.events.table.dateTime": "التاريخ والوقت",
  "admin.events.table.capacity": "السعة",
  "admin.events.table.actions": "الإجراءات",
  "admin.events.filters.ariaLabel": "مرشحات الفعاليات",
  "admin.events.filters.hostLabel": "المضيف",
  "admin.events.filters.allHosts": "كل المضيفين",
  "admin.events.filters.platform": "المنصة",
  "admin.events.filters.providers": "المزوّدون",
  "admin.events.filters.quickLabel": "مرشحات سريعة",
  "admin.events.filters.needsAttention": "يحتاج انتباهًا",
  "admin.events.filters.upcoming": "القادمة",
  "admin.events.filters.past": "الماضية",
  "admin.events.statusFilterLabel": "حالة الفعالية",
  "admin.events.listLabel": "الفعاليات",
  "admin.events.guideLink": "دليل الفعاليات",
  "admin.events.detail.tabsLabel": "أقسام الفعالية",
  "admin.events.detail.overview": "نظرة عامة",
  "admin.events.detail.comments": "التعليقات",
  "admin.events.ownership.platform": "المنصة",
  "admin.events.ownership.provider": "مزوّد",
  "admin.events.providerHostedNote": "مستضافة من مزوّد · {host}",
  "admin.events.addRecording": "إضافة تسجيل",
  "admin.events.exportAll": "تصدير جميع التسجيلات",
  "admin.events.exportedAll": "تم تصدير جميع التسجيلات بصيغة CSV.",
  "admin.events.lifecycle.liveSoon": "تبدأ قريبًا",
  "admin.events.lifecycle.upcoming": "قادمة",
  "admin.events.lifecycle.registrationClosed": "التسجيل مغلق",
  "admin.events.lifecycle.endedNeedsCompletion": "منتهية — تحتاج إكمالًا",
  "admin.events.editTitle": "تعديل الفعالية",
  "admin.events.publishHint":
    "يُنشر فورًا لمزوّدي الخدمة والعملاء.",
  "admin.events.form.sectionBasics": "الأساسيات",
  "admin.events.form.sectionSchedule": "الجدول",
  "admin.events.form.sectionJoin": "رابط الانضمام والملاحظات",
  "admin.events.form.sectionRecording": "التسجيل",
  "admin.events.fields.title": "العنوان",
  "admin.events.fields.titleHint": "{count}/80 حرفًا",
  "admin.events.fields.titlePlaceholder":
    "مثال: كيفية التقديم على تأشيرة طالب ألمانية",
  "admin.events.fields.description": "الوصف",
  "admin.events.fields.descriptionHint":
    "{count}/2000 · 100 حرف على الأقل",
  "admin.events.fields.descriptionPlaceholder":
    "جدول الأعمال والجمهور المستهدف والنتيجة",
  "admin.events.fields.date": "تاريخ الفعالية",
  "admin.events.fields.startTime": "وقت البدء",
  "admin.events.fields.timezone": "المنطقة الزمنية",
  "admin.events.fields.deadline": "موعد إغلاق التسجيل",
  "admin.events.fields.capacity": "السعة",
  "admin.events.fields.link": "رابط الانضمام",
  "admin.events.fields.linkHint":
    "رابط Zoom أو Teams أو رابط جلسة آخر. يُرسل الرابط فقط إلى المسجّلين المؤكدين.",
  "admin.events.fields.thumbnail": "صورة الفعالية",
  "admin.events.fields.thumbnailHint":
    "اختياري · ارفع صورة JPG أو PNG أو WebP (بحد أقصى 5 ميغابايت، ونسبة 4:3 هي الأفضل).",
  "admin.events.fields.notes": "ملاحظات للحضور",
  "admin.events.fields.notesHint": "{count}/500 حرفًا",
  "admin.events.fields.recordingUrl": "رابط التسجيل",
  "admin.events.fields.recordingUrlHint":
    "اختياري · انشر تسجيل الجلسة للمشاركين بعد انتهائها.",
  "admin.events.fields.notesPlaceholder":
    "أي شيء على المشاركين تجهيزه",
  "admin.events.publish": "نشر الفعالية",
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
  "admin.orders.viewOrder": "عرض الطلب",
  "admin.orders.subtitle":
    "كل الطلبات والمشترين والمزوّدين وحالات النزاع على المنصة.",
  "admin.orders.type": "نوع الطلب",
  "admin.orders.count": "{count} طلبات",
  "admin.orders.countOne": "طلب واحد",
  "admin.orders.searchLabel": "البحث في الطلبات",
  "admin.orders.searchPlaceholder": "ابحث عن طلب أو خدمة أو مشتري أو مزوّد",
  "admin.orders.allStatuses": "كل الحالات",
  "admin.orders.allTypes": "كل الأنواع",
  "admin.orders.oneTime": "خدمة لمرة واحدة",
  "admin.orders.timeline": "خطة زمنية",
  "admin.orders.disputesLabel": "النزاعات",
  "admin.orders.disputeAll": "كل الطلبات",
  "admin.orders.disputeActive": "النزاعات النشطة",
  "admin.orders.filteredOrder": "عرض الطلب {id}",
  "admin.orders.clearFilters": "مسح التصفية",
  "admin.orders.updating": "جارٍ تحديث الطلبات…",
  "admin.orders.refreshing": "جارٍ التحديث…",
  "admin.orders.loading": "جارٍ تحميل الطلبات…",
  "admin.orders.tableLabel": "جدول الطلبات",
  "admin.orders.emptyTitle": "لا توجد طلبات في هذا العرض",
  "admin.orders.emptyDescription":
    "عدّل تصفية الحالة أو النوع أو النزاع لرؤية المزيد من الطلبات.",
  "admin.orders.table.order": "الطلب",
  "admin.orders.table.service": "الخدمة",
  "admin.orders.table.parties": "الأطراف",
  "admin.orders.table.amount": "المبلغ",
  "admin.orders.table.dispute": "النزاع",
  "admin.orders.untitled": "خدمة بلا عنوان",
  "admin.orders.detailTitle": "الطلب {id}",
  "admin.orders.detailSection.overview": "نظرة عامة",
  "admin.orders.detailSection.deadlines": "المواعيد النهائية",
  "admin.orders.detailSection.payment": "الدفع والتحويل",
  "admin.orders.detailSection.dispute": "النزاع",
  "admin.orders.payoutStatus": "حالة التحويل",
  "admin.orders.amountToProvider": "المبلغ إلى المزوّد",
  "admin.orders.cancellationRequested": "طُلِب الإلغاء",
  "admin.orders.declineReason": "سبب الرفض",
  "admin.orders.openDisputes": "فتح النزاعات",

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
    "يجمع الجرس في الأعلى روابط الموافقات نفسها، لذا يمكنك البدء من إشعار. يفتح زر إعدادات الخصوصية في تذييل الشريط الجانبي خيارات الموافقة على التحليلات، حيث يمكنك قبول التخزين أو رفضه أو سحبه في أي وقت.",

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
    "ابحث وصفِّ وافتح سجلًا للقراءة فقط لأي طلب على المنصة.",
  "admin.docs.orders.s1Title": "اعثر على الطلب.",
  "admin.docs.orders.s1Text":
    "ابحث برقم الطلب أو الخدمة أو المشتري أو المزوّد. استخدم قائمة الحالة لحالات الطلب الست، وقائمة نوع الطلب للخدمات لمرة واحدة والخطط الزمنية، وقائمة النزاعات للنزاعات النشطة أو حالة نزاع محددة. تبقى عوامل التصفية والصفحة وتصفية عرض الطلب في عنوان الصفحة، لذا يحافظ إعادة التحميل والرجوع/التقدم والروابط المشتركة عليها.",
  "admin.docs.orders.s2Title": "اقرأ القائمة.",
  "admin.docs.orders.s2Text":
    "تُعرض الطلبات من الأحدث أولًا. يعرض كل صف على سطح المكتب أو بطاقة على الهاتف رقم الطلب وتاريخه، والخدمة ونوعها، والأطراف (اسم المشتري وبريده الإلكتروني ورابط المزوّد إن وُجد)، والمبلغ، والحالة، والموعد النهائي مع «متأخر» أو «قريب الاستحقاق» عند الاقتضاء، وحالة النزاع.",
  "admin.docs.orders.s3Title": "افتح سجل الطلب.",
  "admin.docs.orders.s3Text":
    "اختر رقم الطلب أو «عرض الطلب» لفتح سجل طلب للقراءة فقط. يعرض نظرة عامة مع روابط للخدمة والجدول الزمني لطلبات الجدول الزمني والمزوّد، إضافة إلى المواعيد النهائية وملخص الدفع والتحويل وأي نزاع مع رابط «فتح النزاعات». لا يحتوي السجل على إجراءات استرداد أو تعديل.",
  "admin.docs.orders.s4Title": "تعامل مع المال والنزاعات في مكان آخر.",
  "admin.docs.orders.s4Text":
    "تُتخذ قرارات الاسترداد وتحرير الدفعات في النزاعات؛ وتُعالَج مدفوعات المزوّدين في عمليات السحب. من بطاقة نزاع، يفتح «عرض سجل الطلب» صفحة الطلبات مفلترة على ذلك الطلب فقط مع العبارة «عرض الطلب {id}»؛ امسح عامل التصفية لرؤية القائمة الكاملة مرة أخرى.",
  "admin.docs.events.title": "انشر فعاليات المنصة وأشرف على كل الفعاليات",
  "admin.docs.events.summary":
    "الفعاليات جلسات مجانية مسجّلة من Germany Assist ومزوّدين موثّقين. ينشر المشرفون جلسات المنصة ويشرفون على كل جلسة يستضيفها مزوّد من قائمة واحدة.",
  "admin.docs.events.s1Title": "اعثر على أي فعالية.",
  "admin.docs.events.s1Text":
    "تعرض تبويبات الحالة إجماليات الخادم للكل والنشطة والمكتملة والملغاة والمؤرشفة. يطابق البحث العنوان والوصف واسم المزوّد المضيف، ويضيّق مرشح المضيف القائمة إلى كل المضيفين أو المنصة أو المزوّدين. تسمّي عمود المضيف Germany Assist أو المزوّد مع شارة المنصة أو مزوّد. تبدّل المرشحات السريعة بين يحتاج انتباهًا والقادمة والماضية؛ اختر المرشح النشط مجددًا لإزالته. تحت عرض الجهاز اللوحي تتحول الجدولة إلى بطاقات مكدسة مع إجراءي عرض وتعديل.",
  "admin.docs.events.s2Title": "اقرأ البطاقات الإحصائية بدقة.",
  "admin.docs.events.s2Text":
    "الفعاليات النشطة تعرض عدد الفعاليات المفتوحة للتسجيل الآن، لا كل فعالية حالتها نشطة. المقاعد المؤكدة تجمع التسجيلات الحالية عبر جميع الفعاليات. يحتاج انتباهًا يعدّ الفعاليات النشطة التي مضى تاريخها أو موعد تسجيلها إضافة إلى الفعاليات المكتملة التي تفتقد رابط تسجيل؛ واختيار البطاقة يطبّق المرشح نفسه. تُرتّب قوائم القادمة الأقرب موعدًا أولًا، وقوائم الماضية أو المؤرشفة الأحدث أولًا.",
  "admin.docs.events.s3Title": "أنشئ الجلسة.",
  "admin.docs.events.s3Text":
    "اختر إنشاء فعالية. قبل الإرسال يتحقق النموذج من العنوان (3–80 حرفًا) والوصف (100–2000 حرف) وتاريخ من اليوم فصاعدًا ووقت بدء وانتهاء في اليوم نفسه مع انتهاء بعد البدء وموعد إغلاق تسجيل في يوم الفعالية أو قبله وسعة من 1 إلى 500 ورابط فعالية صالح http:// أو https:// وصورة اختيارية. جميع الفعاليات مجانية ولا يوجد إعداد للتسعير. يظهر حقل رابط التسجيل عند التعديل فقط لأن التسجيل يُضاف بعد الجلسة، ويجب أن يبدأ رابط التسجيل بـ https://.",
  "admin.docs.events.s4Title": "اعمل داخل لوحة التفاصيل.",
  "admin.docs.events.s4Text":
    "افتح عرض لرؤية تبويبات نظرة عامة والتسجيلات والتعليقات. تأتي شارات الرأس من دورة حياة الفعالية (قادمة، تبدأ قريبًا، منتهية — تحتاج إكمالًا، التسجيل متاح، التسجيل معلّق، ملغاة أو مؤرشفة) ومن ملكيتها للمنصة أو لمزوّد ومن حالة التسجيل. تعرض نظرة عامة المضيف وموعد الإغلاق وامتلاء المقاعد ورابط الانضمام والملاحظات. عدّل فعالية يستضيفها مزوّد فقط عندما تحتاج إلى التدخل؛ تسمّيها نافذة التعديل مستضافة من مزوّد · {host}. لا يوجد إجراء تعديل للفعاليات الملغاة أو المؤرشفة. وتعرض النظرة العامة أيضًا شريط إشغال المقاعد مع النسبة المئوية.",
  "admin.docs.events.s5Title": "أدِر التسجيلات والتسجيلات المصوّرة.",
  "admin.docs.events.s5Text":
    "يبحث تبويب التسجيلات في الاسم والبريد الإلكتروني والمهنة ويرشّح بالحالة ويعرض ما إذا أُرسل بريد التأكيد ويصدّر CSV حسب المرشحات الحالية. ألغِ مقعدًا أو استعد تسجيلًا ملغيًا بتأكيد مضمّن؛ يُخفى إجراء الاستعادة عندما تكون الفعالية نفسها ملغاة أو مؤرشفة، وتُبلّغ الفعالية الممتلئة بأنه لا يمكن استعادة أي مقعد. تعرض الفعالية المكتملة التي بلا تسجيل تحذيرًا مع إجراء إضافة تسجيل؛ إضافة رابط التسجيل في التعديل تنشره وترسل بريدًا للمسجّلين المؤكدين. يظهر تبويب التعليقات فقط للفعاليات النشطة أو المكتملة التي لها تسجيل، ويمكن للمشرفين الإشراف على التعليقات هناك.",
  "admin.docs.events.s6Title": "غيّر الحالة وأبقِ القائمة محدّثة.",
  "admin.docs.events.s6Text":
    "وضع كمكتملة يغلق التسجيل في الفعالية النشطة حتى تتمكن من نشر التسجيل بعد ذلك. إلغاء الفعالية يطلب تأكيدًا بخطر أولًا ويزيل الجلسة من القوائم العامة ويرسل بريدًا للمسجّلين المؤكدين. الأرشفة تجعل الفعالية للقراءة فقط؛ وإعادة التنشيط تعيد فعالية ملغاة أو مؤرشفة إلى النشاط. تُرسل التذكيرات قبل 24 ساعة وقبل ساعة من بدء الفعاليات النشطة، ويتوقف التسجيل عند 500 مسجّل حتى في الفعاليات الأقدم ذات السعة المخزّنة الأعلى.",
  "admin.docs.events.s7Title": "شريط الملخص ونسبة الامتلاء والتصدير الجماعي.",
  "admin.docs.events.s7Text":
    "يعرض شريط ملخص فوق القائمة الفعاليات القادمة والتسجيلات الحالية ومتوسط نسبة الامتلاء والتسجيلات المعلّقة، وكلها مشتقة من البيانات الموجودة. تتضمن خلايا السعة شريط نسبة امتلاء. توفر الصفوف التي تحتاج إلى انتباه إجراءات مباشرة وضع كمكتملة للجلسات النشطة المنتهية وإضافة تسجيل للجلسات المكتملة دون تسجيل. ينزّل تصدير جميع التسجيلات في الترويسة كل تسجيل عبر جميع الفعاليات كملف CSV واحد بعمود للفعالية.",
  "admin.docs.events.s8Title": "متابعة التسجيلات المفقودة.",
  "admin.docs.events.s8Text":
    "التسجيلات المعلّقة في شريط الملخص زر: يطبّق جزء الفرز السريع التسجيلات المعلّقة الذي يعرض الفعاليات المكتملة التي ما زال رابط تسجيلها مفقودًا. عند فقدان التسجيل، ترسل المنصة بريد تذكير إلى المنشئ بعد 24 ساعة من انتهاء الفعالية وتذكيرًا أخيرًا بعد 72 ساعة؛ وإذا ظل مفقودًا بعد 7 أيام، يتلقى كل المسؤولين بريد تصعيد وإشعارًا داخل التطبيق، يتكرر كل 14 يومًا حتى يتم الحل. يعرض صف الفعاليات في الشريط الجانبي شارة بعدّاد أثناء انتظار التسجيلات للتصعيد. في الفعالية المكتملة دون تسجيل، يرسل إرسال تذكير بريدًا فوريًا إلى المنشئ بغض النظر عن الجدول التلقائي؛ ويبقى عدّاد التذكيرات المخزّن محدودًا باثنين، لذا يبقى جدول التصعيد التلقائي دون تغيير.",
  "admin.docs.events.note":
    "تُدار فعاليات المزوّدين من قبل مضيفها ما لم يتدخل مشرف. تبقى الفعاليات الماضية نشطة حتى يضعها أحد كمكتملة، لذا تظهر تحت يحتاج انتباهًا كمنتهية — تحتاج إكمالًا. يفتح رابط دليل الفعاليات في رأس صفحة الفعاليات هذا الدليل. تغيير الجدول أو رابط الانضمام يرسل التفاصيل المحدثة للمسجّلين؛ والإلغاء يرسل لهم إشعارًا بأن الجلسة أُلغيت. جميع الفعاليات مجانية.",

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

  "admin.docs.affiliates.title": "إدارة برنامج الشركاء",
  "admin.docs.affiliates.summary":
    "الشركاء هم شركاء إحالة بالدعوة فقط. ينشئ المسؤولون الأعلى روابط الدعوة؛ ويراجع المسؤولون الشركاء ويوافقون على دفعات المدفوعات الشهرية.",
  "admin.docs.affiliates.s1Title": "دعوة الشركاء (المسؤول الأعلى).",
  "admin.docs.affiliates.s1Text":
    "افتح الشركاء ← روابط الدعوة وأنشئ رابط تسجيل، اختياريًا مربوطًا ببريد إلكتروني ونسبة عمولة مخصصة. البرنامج غير مُعلن عنه علنًا.",
  "admin.docs.affiliates.s2Title": "مراجعة الشركاء والإحالات.",
  "admin.docs.affiliates.s2Text":
    "يسرد تبويب الشركاء كل شريك مع عدد إحالاته ورصيده المستحق وإجمالي عمولاته. افتح صفًا لعرض العملاء المُحالين وسجل العمولات ودفعات المدفوعات. يرى المسؤولون بيانات العملاء هنا؛ والشركاء لا يرونها أبدًا.",
  "admin.docs.affiliates.s3Title": "الموافقة على دفعة المدفوعات الشهرية.",
  "admin.docs.affiliates.s3Text":
    "تُنشأ الدفعات تلقائيًا في اليوم الأول من كل شهر للأرصدة البالغة 50€ أو أكثر. في دفعات المدفوعات، علّم الدفعة كمدفوعة مع مرجع التحويل البنكي بعد إرسال المال.",
  "admin.docs.affiliates.s4Title": "معالجة الإخفاقات وتغييرات الحالة.",
  "admin.docs.affiliates.s4Text":
    "علّم الدفعة كفاشلة مع ملاحظة فتُرحَّل عمولاتها إلى الشهر التالي. يمكن للمسؤولين الأعلى إيقاف الشركاء أو إعادة تنشيطهم أو إنهاؤهم من عرض التفاصيل؛ والشركاء الموقوفون يتوقفون عن كسب عمولات جديدة.",
  "admin.docs.affiliates.note":
    "عمولات الشركاء 1٪ من إجمالي الطلب، وتُدفع من رسوم المنصة — ولا تُخفض حصة مزود الخدمة البالغة 80٪ أبدًا. ودون 50€ يُرحَّل الرصيد تلقائيًا.",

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
  "admin.events.searchLabel": "البحث في الفعاليات",
  "admin.events.searchPlaceholder": "ابحث بالعنوان أو الوصف أو المضيف",
  "admin.events.recordingAvailableBadge": "التسجيل متاح",
  "admin.events.recordingPendingBadge": "التسجيل معلّق",
  "admin.events.recordingMissing":
    "لا يوجد رابط تسجيل لهذه الفعالية المكتملة بعد.",
  "admin.events.openRecording": "افتح التسجيل",
  "admin.events.filters.recordingsPending": "التسجيلات قيد الانتظار",
  "admin.events.sendRecordingReminder": "إرسال تذكير",
  "admin.events.recordingReminderSent": "تم إرسال التذكير إلى منشئ الحدث.",
  "admin.events.recordingProviderDetected": "تم الكشف: {provider}",
  "admin.events.copyRecordingLink": "نسخ رابط التسجيل",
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
  "admin.events.registrations.restoreRegistration": "استعادة التسجيل",
  "admin.events.registrations.confirmRestore": "تأكيد الاستعادة",
  "admin.events.registrations.restoring": "جارٍ الاستعادة…",
  "admin.events.registrations.restoreConfirm": "استعادة مقعد {name}؟ يُحجز المقعد مجددًا وتُحدَّث السعة.",
  "admin.events.registrations.restoredNotice": "أُعيد التسجيل وحُجز المقعد مجددًا.",
  "admin.events.registrations.confirmationSent": "أُرسل التأكيد {date}",
  "admin.events.registrations.reminder24Sent": "أُرسل تذكير قبل 24 ساعة {date}",
  "admin.events.registrations.reminder1Sent": "أُرسل تذكير قبل ساعة {date}",
  "admin.events.registrations.confirmationPending": "التأكيد معلّق",
  "admin.events.registrations.tableCaption": "تسجيلات الفعالية",
  "admin.events.registrations.statusFilterLabel": "تصفية التسجيلات بالحالة",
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
  "admin.notifications.subtitle":
    "صندوق عمليات مشترك لموافقات الخدمات والنزاعات. تحديد أحد العناصر كمقروء يغيّره لكل المشرفين.",
  "admin.notifications.superAdminSubtitle":
    "صندوق عمليات مشترك لموافقات الخدمات والنزاعات وتنبيهات التحليلات. تحديد أحد العناصر كمقروء يغيّره لكل المشرفين.",
  "admin.notifications.sharedNote":
    "حالة القراءة مشتركة بين جميع المشرفين والمشرفين العامين.",
  "admin.notifications.emptyTitle": "لا توجد إشعارات للمشرفين",
  "admin.notifications.emptyBody":
    "ستظهر موافقات الخدمات والنزاعات وتحديثات المنصة في هذا الصندوق المشترك.",
  "admin.docs.notifications.title": "الإشعارات",
  "admin.docs.notifications.summary":
    "تابع موافقات الخدمات والنزاعات وتحديثات المنصة في صندوق مشترك واحد للمشرفين.",
  "admin.docs.notifications.s1Title": "افتح الصندوق المشترك.",
  "admin.docs.notifications.s1Text":
    "تفتح صفحة الإشعارات على تبويب غير مقروء. استخدم تبويبات غير مقروء والكل ومقروء مع مرشحات الفئة والفترة الزمنية والعاجل؛ تبقى المرشحات المحددة في رابط الصفحة.",
  "admin.docs.notifications.s2Title": "افتح الصفحة المرتبطة.",
  "admin.docs.notifications.s2Text":
    "اختر عنوان إشعار أو إجراءً لتحديده كمقروء وفتح قائمة الطلبات أو سجل الخدمة أو صفحة النزاعات أو قائمة انتظار التحقق المرتبطة. وسّع التفاصيل عندما تكون هناك حقول إضافية.",
  "admin.docs.notifications.s3Title": "تحكّم في حالة القراءة.",
  "admin.docs.notifications.s3Text":
    "استخدم مفتاح القراءة على البطاقة لتبديل إشعار واحد بين مقروء وغير مقروء، أو تحديد الكل كمقروء لمسح كل التنبيهات غير المقروءة. يستعيد التراجع كل إشعار غيّرته عملية تحديد الكل.",
  "admin.docs.notifications.s4Title": "اعرف ما هو مشترك.",
  "admin.docs.notifications.s4Text":
    "يتشارك جميع المشرفين والمشرفين العامين هذا الصندوق، لذا تحديد عنصر كمقروء يغيّره للفريق بأكمله. تظهر تنبيهات التحليلات للمشرفين العامين فقط.",
  "admin.docs.notifications.note":
    "يعرض تبويب الإشعارات في الشريط الجانبي وجرس الشريط العلوي عدد الإشعارات غير المقروءة. فتح الإشعار يجعله مقروءًا لكل المشرفين.",

  "admin.docs.support.title": "بلاغات الدعم",
  "admin.docs.support.summary":
    "اقرأ البلاغات المرسلة من جميع لوحات التحكم، وسجّل التقدم وضع علامة الحل عليها.",
  "admin.docs.support.s1Title": "افتح بلاغات الدعم.",
  "admin.docs.support.s1Text":
    "افتح بلاغات الدعم من الشريط الجانبي للوحة التحكم. صفِّ حسب الحالة أو الموضوع وابحث في العناوين والرسائل للعثور على بلاغ.",
  "admin.docs.support.s2Title": "راجع البلاغ.",
  "admin.docs.support.s2Text":
    "افتح بلاغًا لقراءة الرسالة والمُبلِّغ وبريد الحساب والدور وسياق الصفحة أو الطلب أو الخدمة المرفق. يفتح «الرد بالبريد الإلكتروني» برنامج البريد لديك بعنوان المُبلِّغ.",
  "admin.docs.support.s3Title": "تابع الحالة وأغلقها.",
  "admin.docs.support.s3Text":
    "انقل البلاغ إلى قيد المراجعة أثناء العمل عليه، وإلى محلول عند الانتهاء. الملاحظات الداخلية مرئية للمشرفين فقط.",
  "admin.docs.support.note":
    "تُخزَّن البلاغات في قاعدة بيانات المنصة ولا يمكن حذفها من هذه الصفحة. لا تلصق كلمات مرور أو أرقام بطاقات أو أسرارًا في الملاحظات الداخلية.",
  "admin.docs.safety.title": "الثقة والأمان",
  "admin.docs.safety.summary":
    "راجع إشارات النشاط المشبوه المكتشفة، وراقب مخاطر مقدمي الخدمات والمستخدمين، واضبط عتبات الكشف.",
  "admin.docs.safety.s1Title": "افتح الثقة والأمان.",
  "admin.docs.safety.s1Text":
    "افتح الثقة والأمان من الشريط الجانبي للوحة التحكم. يعرض موجز الإشارات كل إشارة مكتشفة — مشاركة بيانات الاتصال وتوجيه الدفع والإلغاء بعد المحادثة واندفاع التقييمات وشذوذ السرعة وتعدد الحسابات واسترداد المدفوعات — مع تصفية حسب النوع والخطورة والحالة.",
  "admin.docs.safety.s2Title": "راجع إشارة.",
  "admin.docs.safety.s2Text":
    "ضع علامة قيد المراجعة على الإشارة أثناء التحقيق، ثم مؤكدة أو مُصعّدة أو مرفوضة. تخزن الإشارات المراجع والبيانات الوصفية المحسوبة فقط، وليس محتوى الرسائل أبدًا. الكشف لا يعلق أو يحذر أي شخص تلقائيًا.",
  "admin.docs.safety.s3Title": "راقب المخاطر.",
  "admin.docs.safety.s3Text":
    "تجمع لوحة المخاطر الإشارات النشطة في درجات مخاطر لمقدمي الخدمات والمستخدمين، وتُعاد حسابها كل 6 ساعات. افتح ملف مخاطر مقدم خدمة لمعدل الإلغاء مقارنة بمتوسط المنصة وسرعة التقييمات والارتباط بين المحادثة والإلغاء والحسابات المرتبطة.",
  "admin.docs.safety.s4Title": "اضبط قواعد التنبيه.",
  "admin.docs.safety.s4Text":
    "تحدد قواعد التنبيه العتبات التي يستخدمها الكشف — معدل الإلغاء وفترة ما بعد المحادثة واندفاع التقييمات وسرعة التسجيل واسترداد المدفوعات. تسري التغييرات على التشغيل المجدول التالي، ويمكن للإشارات عالية أو حرجة الخطورة أيضًا إشعار المسؤولين بالبريد الإلكتروني عندما تتضمن القاعدة قناة البريد الإلكتروني.",
  "admin.docs.safety.note":
    "تُحذف الإشارات الخام بعد 90 يومًا؛ وتُحفظ الحالات المؤكدة والمُصعّدة كسجل للإجراءات. تبقى إجراءات التنفيذ في إدارة مقدمي الخدمات.",

  "admin.supportReports.title": "بلاغات الدعم",
  "admin.supportReports.subtitle":
    "بلاغات مرسلة من جميع لوحات التحكم. افتح بلاغًا لقراءة الرسالة والرد بالبريد الإلكتروني وتحديث حالته.",
  "admin.supportReports.tab.all": "الكل",
  "admin.supportReports.tab.received": "مستلم",
  "admin.supportReports.tab.inReview": "قيد المراجعة",
  "admin.supportReports.tab.resolved": "محلول",
  "admin.supportReports.status.received": "مستلم",
  "admin.supportReports.status.in_review": "قيد المراجعة",
  "admin.supportReports.status.resolved": "محلول",
  "admin.supportReports.searchLabel": "البحث في البلاغات",
  "admin.supportReports.searchPlaceholder": "ابحث في العناوين والرسائل",
  "admin.supportReports.searchSubmit": "بحث",
  "admin.supportReports.categoryLabel": "الموضوع",
  "admin.supportReports.category.all": "كل المواضيع",
  "admin.supportReports.category.account": "الحساب أو تسجيل الدخول",
  "admin.supportReports.category.payment": "الدفع أو الأرباح",
  "admin.supportReports.category.order": "الطلب أو الخدمة",
  "admin.supportReports.category.technical": "مشكلة تقنية",
  "admin.supportReports.category.abuse": "الإساءة أو السلامة",
  "admin.supportReports.category.other": "شيء آخر",
  "admin.supportReports.table.caption": "بلاغات الدعم",
  "admin.supportReports.column.reference": "المرجع",
  "admin.supportReports.column.subject": "الموضوع",
  "admin.supportReports.column.category": "الفئة",
  "admin.supportReports.column.reporter": "المُبلِّغ",
  "admin.supportReports.column.provider": "المزوّد",
  "admin.supportReports.column.created": "تاريخ الإرسال",
  "admin.supportReports.column.status": "الحالة",
  "admin.supportReports.openReport": "فتح البلاغ {reference}",
  "admin.supportReports.loading": "جارٍ تحميل بلاغات الدعم…",
  "admin.supportReports.loadError":
    "تعذّر تحميل بلاغات الدعم. يرجى المحاولة مرة أخرى.",
  "admin.supportReports.emptyTitle": "لا توجد بلاغات دعم",
  "admin.supportReports.emptyBody":
    "ستظهر هنا البلاغات المرسلة من أي لوحة تحكم.",
  "admin.supportReports.emptyFilteredTitle":
    "لا توجد بلاغات تطابق هذه المرشحات",
  "admin.supportReports.emptyFilteredBody":
    "جرّب حالة أو موضوعًا أو كلمة بحث أخرى.",
  "admin.supportReports.clearFilters": "مسح المرشحات",
  "admin.supportReports.reporterFallback": "مُبلِّغ غير معروف",
  "admin.supportReports.providerFallback": "—",
  "admin.supportReports.detail.heading": "بلاغ دعم",
  "admin.supportReports.detail.loading": "جارٍ تحميل البلاغ…",
  "admin.supportReports.detail.loadError":
    "تعذّر تحميل هذا البلاغ. يرجى المحاولة مرة أخرى.",
  "admin.supportReports.detail.back": "العودة إلى بلاغات الدعم",
  "admin.supportReports.detail.reference": "المرجع",
  "admin.supportReports.detail.category": "الموضوع",
  "admin.supportReports.detail.submitted": "أُرسل",
  "admin.supportReports.detail.updated": "آخر تحديث",
  "admin.supportReports.detail.resolvedAt": "تاريخ الحل",
  "admin.supportReports.detail.message": "الرسالة",
  "admin.supportReports.detail.reporter": "المُبلِّغ",
  "admin.supportReports.detail.reporterName": "الاسم",
  "admin.supportReports.detail.reporterEmail": "بريد الحساب الإلكتروني",
  "admin.supportReports.detail.reporterRole": "الدور",
  "admin.supportReports.detail.provider": "المزوّد",
  "admin.supportReports.detail.context": "السياق المرفق",
  "admin.supportReports.detail.contextEmpty":
    "لم يُرفق أي سياق بهذا البلاغ.",
  "admin.supportReports.detail.sourcePath": "الصفحة",
  "admin.supportReports.detail.order": "الطلب",
  "admin.supportReports.detail.service": "الخدمة",
  "admin.supportReports.detail.locale": "اللغة",
  "admin.supportReports.detail.theme": "المظهر",
  "admin.supportReports.detail.build": "إصدار التطبيق",
  "admin.supportReports.detail.notificationFailed":
    "فشل إرسال إشعار البريد الإلكتروني لهذا البلاغ.",
  "admin.supportReports.detail.internalNote": "ملاحظة داخلية",
  "admin.supportReports.detail.internalNoteHint":
    "يرى هذه الملاحظة المشرفون فقط. لا تلصق كلمات مرور أو أرقام بطاقات أو أسرارًا.",
  "admin.supportReports.detail.saveNote": "حفظ الملاحظة",
  "admin.supportReports.detail.savingNote": "جارٍ الحفظ…",
  "admin.supportReports.detail.noteSaved": "تم حفظ الملاحظة الداخلية.",
  "admin.supportReports.detail.noteError":
    "تعذّر حفظ الملاحظة. يرجى المحاولة مرة أخرى.",
  "admin.supportReports.detail.actions": "إجراءات الحالة",
  "admin.supportReports.detail.startReview": "بدء المراجعة",
  "admin.supportReports.detail.markResolved": "تعليم كمحلول",
  "admin.supportReports.detail.reopen": "إعادة الفتح إلى قيد المراجعة",
  "admin.supportReports.detail.updating": "جارٍ التحديث…",
  "admin.supportReports.detail.statusUpdated":
    "تم تحديث الحالة إلى {status}.",
  "admin.supportReports.detail.statusError":
    "تعذّر تحديث حالة البلاغ. يرجى المحاولة مرة أخرى.",
  "admin.supportReports.detail.replyByEmail": "الرد بالبريد الإلكتروني",

  "route.account-deletions": "حذف الحسابات",

  "admin.accountDeletions.title": "حذف الحسابات",
  "admin.accountDeletions.subtitle":
    "راجع طلبات حذف الحسابات خلال فترة الانتظار البالغة 14 يومًا. افتح الطلب لمراجعة العوائق والسجل والملاحظات الداخلية.",
  "admin.accountDeletions.tabsLabel": "حالة طلبات حذف الحسابات",
  "admin.accountDeletions.tab.scheduled": "مجدول",
  "admin.accountDeletions.tab.blocked": "محظور",
  "admin.accountDeletions.tab.completed": "مكتمل",
  "admin.accountDeletions.tab.cancelled": "ملغى",
  "admin.accountDeletions.status.scheduled": "مجدول",
  "admin.accountDeletions.status.blocked": "محظور",
  "admin.accountDeletions.status.completed": "مكتمل",
  "admin.accountDeletions.status.cancelled": "ملغى",
  "admin.accountDeletions.reason.noLongerNeeded":
    "لم تعد هناك حاجة إليه",
  "admin.accountDeletions.reason.privacyConcern": "مخاوف الخصوصية",
  "admin.accountDeletions.reason.tooExpensive": "مكلف جدًا",
  "admin.accountDeletions.reason.switchedService": "تغيير الخدمة",
  "admin.accountDeletions.reason.other": "أخرى",
  "admin.accountDeletions.actor.admin": "مشرف",
  "admin.accountDeletions.actor.superAdmin": "مشرف عام",
  "admin.accountDeletions.actor.user": "المستخدم",
  "admin.accountDeletions.actor.provider": "مقدّم الخدمة",
  "admin.accountDeletions.actor.system": "النظام",
  "admin.accountDeletions.withdrawalStatus.requested": "مطلوب",
  "admin.accountDeletions.withdrawalStatus.processing": "قيد المعالجة",
  "admin.accountDeletions.withdrawalStatus.paid": "مدفوع",
  "admin.accountDeletions.withdrawalStatus.failed": "فشل",
  "admin.accountDeletions.withdrawalStatus.cancelled": "ملغى",
  "admin.accountDeletions.withdrawalStatus.pending": "قيد الانتظار",
  "admin.accountDeletions.searchLabel": "البحث في الطلبات",
  "admin.accountDeletions.searchPlaceholder":
    "ابحث بالاسم أو البريد الإلكتروني",
  "admin.accountDeletions.searchSubmit": "بحث",
  "admin.accountDeletions.table.caption": "طلبات حذف الحسابات",
  "admin.accountDeletions.column.account": "الحساب",
  "admin.accountDeletions.column.requested": "تاريخ الطلب",
  "admin.accountDeletions.column.scheduledFor": "مجدول في",
  "admin.accountDeletions.column.timeRemaining": "الوقت المتبقي",
  "admin.accountDeletions.column.reason": "السبب",
  "admin.accountDeletions.column.blockers": "العوائق",
  "admin.accountDeletions.column.status": "الحالة",
  "admin.accountDeletions.openRequest":
    "فتح طلب الحذف الخاص بـ {name}",
  "admin.accountDeletions.openRequestAction": "فتح الطلب",
  "admin.accountDeletions.loading":
    "جارٍ تحميل طلبات حذف الحسابات…",
  "admin.accountDeletions.loadError":
    "تعذّر تحميل طلبات حذف الحسابات. يرجى المحاولة مرة أخرى.",
  "admin.accountDeletions.emptyTitle": "لا توجد طلبات حذف حسابات",
  "admin.accountDeletions.emptyBody":
    "تظهر الطلبات الجديدة هنا بمجرد أن يبدأ المستخدم عملية الحذف.",
  "admin.accountDeletions.emptyFilteredTitle":
    "لا توجد طلبات تطابق هذه المرشحات",
  "admin.accountDeletions.emptyFilteredBody":
    "جرّب حالة أخرى أو كلمة بحث أخرى.",
  "admin.accountDeletions.clearFilters": "مسح المرشحات",
  "admin.accountDeletions.userFallback": "مستخدم غير معروف",
  "admin.accountDeletions.time.dueNow": "مستحق الآن",
  "admin.accountDeletions.duration.daysHours": "{days} ي {hours} س",
  "admin.accountDeletions.duration.hoursMinutes": "{hours} س {minutes} د",
  "admin.accountDeletions.duration.minutes": "{minutes} د",
  "admin.accountDeletions.duration.underMinute": "<1 د",

  "admin.accountDeletions.detail.heading": "طلب حذف حساب",
  "admin.accountDeletions.detail.loading": "جارٍ تحميل طلب الحذف…",
  "admin.accountDeletions.detail.loadError":
    "تعذّر تحميل طلب الحذف هذا. يرجى المحاولة مرة أخرى.",
  "admin.accountDeletions.detail.back": "العودة إلى حذف الحسابات",
  "admin.accountDeletions.detail.requestSummary": "ملخص الطلب",
  "admin.accountDeletions.detail.requestId": "معرّف الطلب",
  "admin.accountDeletions.detail.timeRemaining": "الوقت المتبقي",
  "admin.accountDeletions.detail.reasonCategory": "فئة السبب",
  "admin.accountDeletions.detail.reasonText": "سبب المستخدم",
  "admin.accountDeletions.detail.reasonEmpty":
    "لم يُذكر سبب نصي حر.",
  "admin.accountDeletions.detail.blockedReason": "سبب الحظر",
  "admin.accountDeletions.detail.cancelledBy": "أُلغي بواسطة",
  "admin.accountDeletions.detail.cancelledByUser": "المستخدم",
  "admin.accountDeletions.detail.cancelledByAdmin":
    "مشرف (المعرّف {id})",
  "admin.accountDeletions.detail.cancelledByAdminNoId": "مشرف",
  "admin.accountDeletions.detail.cancelledBySystem": "النظام",
  "admin.accountDeletions.detail.blockers": "العوائق",
  "admin.accountDeletions.detail.blockersEmpty":
    "لا توجد عوائق نشطة مسجّلة.",
  "admin.accountDeletions.detail.blockerAmount": "المبلغ",
  "admin.accountDeletions.detail.blockerCount": "العدد",
  "admin.accountDeletions.detail.blockerDetails": "التفاصيل",
  "admin.accountDeletions.detail.blockerFinanceLinkLabel": "صفحة المالية",
  "admin.accountDeletions.detail.blockerFinanceLink":
    "فتح صفحة المالية",
  "admin.accountDeletions.detail.actions.heading": "إجراءات المشرف",
  "admin.accountDeletions.detail.actions.policy":
    "لا يمكن للمشرفين الموافقة على الحذف أو تنفيذه أو تقصير فترة الـ 14 يومًا أو استعادة حذف مكتمل. لا يمكن إلغاء الطلب المعلّق إلا مع ملاحظة.",
  "admin.accountDeletions.detail.actions.cancel": "إلغاء الطلب",
  "admin.accountDeletions.detail.actions.cancelUnavailable":
    "لا يمكن إلغاء هذا الطلب لأن حالته أصبحت {status}.",
  "admin.accountDeletions.detail.actions.cancelDialogTitle":
    "إلغاء طلب حذف الحساب",
  "admin.accountDeletions.detail.actions.cancelDialogBody":
    "يؤدي الإلغاء إلى استعادة الحساب وإرسال بريد إلكتروني إلى المستخدم. لا يمكن تقصير فترة الـ 14 يومًا؛ ويمكن للمستخدم بدء طلب جديد لاحقًا. الملاحظة مطلوبة وتُحفظ في سجل التدقيق.",
  "admin.accountDeletions.detail.actions.cancelNoteLabel":
    "ملاحظة الإلغاء",
  "admin.accountDeletions.detail.actions.cancelNoteHint":
    "مطلوبة. اشرح سبب إلغاء الطلب؛ ستُحفظ هذه الملاحظة في سجل التدقيق.",
  "admin.accountDeletions.detail.actions.cancelNotePlaceholder":
    "لماذا يُلغى طلب الحذف هذا؟",
  "admin.accountDeletions.detail.actions.cancelNoteRequired":
    "أدخل ملاحظة قبل إلغاء الطلب.",
  "admin.accountDeletions.detail.actions.cancelConfirm": "إلغاء الطلب",
  "admin.accountDeletions.detail.actions.cancelConfirming":
    "جارٍ الإلغاء…",
  "admin.accountDeletions.detail.actions.cancelClose": "إبقاء الطلب",
  "admin.accountDeletions.detail.actions.cancelSuccess":
    "تم إلغاء طلب الحذف. أُرسل بريد إلكتروني إلى المستخدم.",
  "admin.accountDeletions.detail.actions.cancelError":
    "تعذّر إلغاء طلب الحذف هذا. يرجى المحاولة مرة أخرى.",
  "admin.accountDeletions.detail.actions.cancelConflict":
    "لم يعد من الممكن إلغاء هذا الطلب.",
  "admin.accountDeletions.detail.note.heading": "الملاحظات الداخلية",
  "admin.accountDeletions.detail.note.description":
    "يرى الملاحظات الداخلية المشرفون فقط. تُحفظ كل ملاحظة مع معرّف المشرف والطابع الزمني.",
  "admin.accountDeletions.detail.note.label": "إضافة ملاحظة داخلية",
  "admin.accountDeletions.detail.note.hint":
    "مطلوبة. لا تلصق كلمات مرور أو أرقام بطاقات أو أسرارًا.",
  "admin.accountDeletions.detail.note.placeholder":
    "أضف سياقًا لفريق المشرفين",
  "admin.accountDeletions.detail.note.required":
    "أدخل ملاحظة قبل الحفظ.",
  "admin.accountDeletions.detail.note.save": "حفظ الملاحظة",
  "admin.accountDeletions.detail.note.saving": "جارٍ الحفظ…",
  "admin.accountDeletions.detail.note.saved":
    "تم حفظ الملاحظة الداخلية.",
  "admin.accountDeletions.detail.note.error":
    "تعذّر حفظ الملاحظة. يرجى المحاولة مرة أخرى.",
  "admin.accountDeletions.detail.note.historyHeading":
    "الملاحظات المحفوظة",
  "admin.accountDeletions.detail.note.empty":
    "لا توجد ملاحظات داخلية بعد.",
  "admin.accountDeletions.detail.note.undated": "التاريخ غير مسجّل",
  "admin.accountDeletions.detail.note.adminId": "معرّف المشرف {id}",
  "admin.accountDeletions.detail.dates.heading": "التواريخ المهمة",
  "admin.accountDeletions.detail.dates.requestedAt": "تاريخ الطلب",
  "admin.accountDeletions.detail.dates.scheduledFor": "مجدول في",
  "admin.accountDeletions.detail.dates.blockedAt": "تاريخ الحظر",
  "admin.accountDeletions.detail.dates.cancelledAt": "تاريخ الإلغاء",
  "admin.accountDeletions.detail.dates.completedAt": "تاريخ الاكتمال",
  "admin.accountDeletions.detail.dates.reminderSentAt":
    "إرسال التذكير",
  "admin.accountDeletions.detail.timeline.heading":
    "الجدول الزمني للطلب",
  "admin.accountDeletions.detail.timeline.empty":
    "لم تُسجّل أي أحداث بعد.",
  "admin.accountDeletions.detail.timeline.requested": "طُلب الحذف",
  "admin.accountDeletions.detail.timeline.scheduledFor":
    "تاريخ الحذف المجدول",
  "admin.accountDeletions.detail.timeline.reminderSent":
    "أُرسل تذكير قبل 48 ساعة",
  "admin.accountDeletions.detail.timeline.blocked": "تم حظر الطلب",
  "admin.accountDeletions.detail.timeline.cancelled": "أُلغي الطلب",
  "admin.accountDeletions.detail.timeline.completed":
    "تم إخفاء هوية الحساب وإكمال الحذف",
  "admin.accountDeletions.detail.notifications.heading": "سجل الإشعارات",
  "admin.accountDeletions.detail.notifications.empty":
    "لا توجد إشعارات إدارية مسجلة لهذا الطلب.",
  "admin.accountDeletions.detail.notifications.untitled": "إشعار حذف الحساب",
  "admin.accountDeletions.detail.audit.heading": "سجل التدقيق",
  "admin.accountDeletions.detail.audit.empty":
    "لم تُسجّل أي إدخالات تدقيق.",
  "admin.accountDeletions.detail.audit.entryLabel": "تدقيق: {action}",
  "admin.accountDeletions.detail.audit.actor": "المنفّذ",
  "admin.accountDeletions.detail.audit.reason": "السبب",
  "admin.accountDeletions.detail.audit.oldValue": "قبل",
  "admin.accountDeletions.detail.audit.newValue": "بعد",
  "admin.accountDeletions.detail.related.user": "سجل المستخدم",
  "admin.accountDeletions.detail.related.openUsers":
    "فتح سجلات المستخدمين",
  "admin.accountDeletions.detail.related.name": "الاسم",
  "admin.accountDeletions.detail.related.email": "البريد الإلكتروني",
  "admin.accountDeletions.detail.related.role": "الدور",
  "admin.accountDeletions.detail.related.id": "معرّف المستخدم",
  "admin.accountDeletions.detail.related.withdrawals": "عمليات السحب",
  "admin.accountDeletions.detail.related.openWithdrawals":
    "فتح عمليات السحب",
  "admin.accountDeletions.detail.related.noWithdrawals":
    "لم يتم العثور على عمليات سحب لهذا الحساب.",
  "admin.accountDeletions.detail.related.finalBalance": "الرصيد النهائي",
  "admin.accountDeletions.detail.related.orders": "الطلبات",
  "admin.accountDeletions.detail.related.openOrders": "فتح الطلبات",
  "admin.accountDeletions.detail.related.noOrders":
    "لم يتم العثور على طلبات لهذا الحساب.",
  "admin.accountDeletions.detail.related.orderLink": "فتح الطلب {id}",

  "admin.docs.accountDeletions.title": "مراجعة طلبات حذف الحسابات",
  "admin.docs.accountDeletions.summary":
    "اطّلع على طلبات الحذف خلال فترة الانتظار الثابتة البالغة 14 يومًا، وافحص العوائق، وألغِ الطلب المعلّق مع ملاحظة.",
  "admin.docs.accountDeletions.s1Title": "افتح حذف الحسابات.",
  "admin.docs.accountDeletions.s1Text":
    "افتح حذف الحسابات من الشريط الجانبي للوحة التحكم؛ الصفحة متاحة للمشرفين والمشرفين الأعلى. استخدم تبويبات مجدول ومحظور ومكتمل وملغى، وابحث بالاسم أو البريد الإلكتروني. تبويب مجدول هو الافتراضي.",
  "admin.docs.accountDeletions.s2Title": "اقرأ الطلب.",
  "admin.docs.accountDeletions.s2Text":
    "افتح الطلب لترى فئة السبب ونصه والتواريخ المهمة والعوائق مع المبالغ وروابط المالية والجدول الزمني وسجل التدقيق والملاحظات الداخلية ومنطقة سجلات مرتبطة مع اختصارات إلى المستخدمين وعمليات السحب والطلبات؛ ويرتبط كل طلب بمعاينة الطلب الخاصة به.",
  "admin.docs.accountDeletions.s3Title": "اعرف ما يمنع الحذف.",
  "admin.docs.accountDeletions.s3Text":
    "يُمنع الحذف ما دام أي مما يلي قائمًا: رصيد متاح لمقدّم الخدمة، أو سحب مطلوب أو قيد المعالجة، أو أرباح معلّقة لم تُسوَّ بعد، أو طلبات أو نزاعات مفتوحة، أو مؤسسة مقدّم خدمة تضم أعضاء فريق متبقين أو خدمات معتمدة نشطة أو فعاليات نشطة، أو طلب آخر معلّق، أو تغيير لكلمة المرور أو التحقق بخطوتين خلال آخر 24 ساعة. يجب تعليم عمليات السحب كمدفوعة قبل تنفيذ الحذف. يمكن لمقدّمي الخدمة تسوية الأرصدة الأقل من 50 يورو عبر سحب الرصيد المتبقي من مسار الحذف. تعيد مهمة العامل التي تعمل كل ساعة فحص العوائق في الوقت المجدول وتحظر بدل إخفاء الهوية إذا بقي أي عائق، فلا يُحذف شيء ما دامت هناك أموال مستحقة؛ ولا يمكن للمشرفين الموافقة على الحذف أو تنفيذه.",
  "admin.docs.accountDeletions.s4Title":
    "ألغِ فقط عند الحاجة وأضف ملاحظات داخلية.",
  "admin.docs.accountDeletions.s4Text":
    "إلغاء الطلب متاح فقط للطلبات المجدولة والمحظورة ويتطلب ملاحظة (حتى 1000 حرف)؛ الإلغاء يعيد الحساب ويلغي إيقاف الخدمات التي أوقفها الطلب ويرسل بريدًا إلكترونيًا للمستخدم ويُسجّل في سجل التدقيق. حفظ ملاحظة داخلية يخزّن ملاحظة بطابع زمني ومعرّف المشرف يراها المشرفون فقط.",
  "admin.docs.accountDeletions.note":
    "لا يمكن للمشرفين الموافقة على الحذف أو تنفيذه أو تقصير الفترة أو استعادة طلب مكتمل. فترة الـ 14 يومًا ثابتة؛ وتُخفي مهمة العامل التي تعمل كل ساعة هوية الحسابات عند انتهاء الفترة مع بقاء السجلات المالية وسجلات التدقيق مرتبطة بمعرّف المستخدم الداخلي؛ وتبقى الطلبات الملغاة والمحظورة والمكتملة محفوظة. يحتفظ الطلب المحظور بتواريخه الأصلية، وعلى المستخدم حل العوائق وإعادة التقديم لبدء فترة انتظار جديدة مدتها 14 يومًا. لا تلصق كلمات مرور أو أرقام بطاقات أو أسرارًا في الملاحظات.",

  // Provider type change requests review queue
  "admin.typeRequests.title": "طلبات تغيير نوع حساب مزوّد الخدمة",
  "admin.typeRequests.subtitle":
    "راجع طلبات المستقلين للتحول إلى حساب شركة أو مدرسة. تؤدي الموافقة إلى تغيير نوع حساب مزوّد الخدمة وحفظ بياناته القانونية المراجَعة.",
  "admin.typeRequests.statusFilter": "تصفية حسب الحالة",
  "admin.typeRequests.all": "الكل",
  "admin.typeRequests.typeCompany": "شركة",
  "admin.typeRequests.typeSchool": "مدرسة",
  "admin.typeRequests.table.provider": "مزوّد الخدمة",
  "admin.typeRequests.table.requestedType": "النوع المطلوب",
  "admin.typeRequests.table.legalDetails": "البيانات القانونية",
  "admin.typeRequests.table.documents": "المستندات",
  "admin.typeRequests.requestTitle": "الطلب #{id}",
  "admin.typeRequests.submittedOn": "أُرسل في {date}",
  "admin.typeRequests.viewProfile": "عرض الملف الشخصي",
  "admin.typeRequests.currentType": "النوع الحالي: {type}",
  "admin.typeRequests.legalName": "الاسم القانوني",
  "admin.typeRequests.registrationNumber": "رقم التسجيل",
  "admin.typeRequests.vatId": "الرقم الضريبي",
  "admin.typeRequests.legalAddress": "العنوان",
  "admin.typeRequests.notes": "ملاحظات",
  "admin.typeRequests.rejectionReason": "سبب الرفض",
  "admin.typeRequests.noDocuments": "لا توجد مستندات مرفقة",
  "admin.typeRequests.downloadDocument": "تنزيل المستند",
  "admin.typeRequests.confirmRejection": "رفض الطلب",
  "admin.typeRequests.rejectPrompt":
    "أضف سببًا اختياريًا يمكن لمزوّد الخدمة قراءته في محرر ملفه الشخصي.",
  "admin.typeRequests.rejectionPlaceholder": "السبب (اختياري)",
  "admin.typeRequests.approveSuccess":
    "تمت الموافقة على الطلب. أصبح لدى {name} نوع الحساب المطلوب والبيانات القانونية المراجَعة.",
  "admin.typeRequests.rejectSuccess":
    "تم رفض الطلب. يمكن لمزوّد الخدمة إرسال طلب جديد.",
  "admin.typeRequests.empty": "لا توجد طلبات تغيير نوع حساب في هذا العرض.",

  // Admin guide: type change requests section
  "admin.docs.typeRequests.title": "طلبات تغيير نوع الحساب",
  "admin.docs.typeRequests.summary":
    "راجع طلبات المستقلين للتحول إلى حساب شركة أو مدرسة.",
  "admin.docs.typeRequests.s1Title": "افتح قائمة المراجعة",
  "admin.docs.typeRequests.s1Text":
    "تجد طلبات نوع الحساب تحت مزوّدي الخدمة في الشريط الجانبي. تظهر الطلبات قيد الانتظار مع مزوّد الخدمة والنوع المطلوب وتاريخ الإرسال.",
  "admin.docs.typeRequests.s2Title": "تحقق من البيانات",
  "admin.docs.typeRequests.s2Text":
    "قارن الاسم القانوني ورقم التسجيل والرقم الضريبي والعنوان بالمستندات المرفقة. نزّل كل مستند للتحقق من مطابقته للبيانات.",
  "admin.docs.typeRequests.s3Title": "موافقة أو رفض",
  "admin.docs.typeRequests.s3Text":
    "تؤدي الموافقة إلى تغيير نوع حساب مزوّد الخدمة فورًا وحفظ البيانات القانونية المراجَعة في الملف الشخصي. عند الرفض يُحفظ سبب اختياري يمكن لمزوّد الخدمة قراءته، ويمكنه بعدها إرسال طلب جديد.",
  "admin.docs.typeRequests.note":
    "يمكن لمزوّد الخدمة أن يكون لديه طلب قيد الانتظار واحد فقط. إذا تغيّر نوع الحساب بعد الإرسال، تفشل الموافقة ويجب رفض الطلب. لا يمكن للحسابات المستقلة تغيير النوع من محرر الملف الشخصي — يرفض الخادم التغييرات المباشرة.",
  "admin.employerInvites.title": "دعوات أصحاب العمل",
  "admin.employerInvites.subtitle": "حسابات أصحاب العمل متاحة بالدعوة فقط. أنشئ رابط تسجيل وأرسله إلى صاحب العمل.",
  "admin.employerInvites.createTitle": "دعوة صاحب عمل",
  "admin.employerInvites.createHint": "يتلقى صاحب العمل بريدًا إلكترونيًا برابط آمن لإنشاء حسابه.",
  "admin.employerInvites.email": "البريد الإلكتروني",
  "admin.employerInvites.companyName": "اسم الشركة",
  "admin.employerInvites.create": "إنشاء رابط الدعوة",
  "admin.employerInvites.creating": "جارٍ الإنشاء…",
  "admin.employerInvites.inviteCreated": "تم إنشاء الدعوة",
  "admin.employerInvites.inviteRevoked": "تم إلغاء الدعوة",
  "admin.employerInvites.inviteResent": "تمت إعادة إرسال الدعوة",
  "admin.employerInvites.signupLink": "رابط التسجيل",
  "admin.employerInvites.copyLink": "نسخ الرابط",
  "admin.employerInvites.copied": "تم النسخ",
  "admin.employerInvites.listTitle": "الدعوات",
  "admin.employerInvites.emptyTitle": "لا توجد دعوات بعد",
  "admin.employerInvites.emptyBody": "أنشئ رابط دعوة لإضافة أول صاحب عمل.",
  "admin.employerInvites.status": "الحالة",
  "admin.employerInvites.created": "أُنشئت",
  "admin.employerInvites.resend": "إعادة إرسال",
  "admin.employerInvites.revoke": "إلغاء",
  "admin.employerInvites.status.pending": "قيد الانتظار",
  "admin.employerInvites.status.accepted": "مقبولة",
  "admin.employerInvites.status.revoked": "ملغاة",
  "admin.employerInvites.status.expired": "منتهية",
  "admin.docs.employers.title": "دعوة أصحاب العمل",
  "admin.docs.employers.summary": "حسابات أصحاب العمل متاحة بالدعوة فقط. أنت تنشئ رابط التسجيل؛ لا يسجل صاحب العمل عبر الصفحة العامة أبدًا.",
  "admin.docs.employers.s1Title": "افتح دعوات أصحاب العمل",
  "admin.docs.employers.s1Text": "ابحث عن دعوات أصحاب العمل في الشريط الجانبي. تعرض كل دعوة ببريدها الإلكتروني وشركتها وحالتها.",
  "admin.docs.employers.s2Title": "أنشئ رابطاً",
  "admin.docs.employers.s2Text": "أدخل البريد الإلكتروني ل صاحب العمل واسم الشركة ثم أنشئ الدعوة. يظهر رابط التسجيل الخام مرة واحدة — انسخه وأرسله إلى صاحب العمل. يتم أيضًا إرسال بريد إلكتروني يحتوي على الرابط تلقائيًا.",
  "admin.docs.employers.s3Title": "إلغاء أو إعادة إرسال",
  "admin.docs.employers.s3Text": "يمكن إلغاء الدعوات قيد الانتظار (يتوقف الرابط عن العمل) أو إعادة إرسالها (يتم إنشاء رابط جديد وإرساله بالبريد). لا يمكن تغيير الدعوات المقبولة أو الملغاة أو المنتهية.",
  "admin.docs.employers.note": "يمكن للمسؤولين والمسؤولين الفائقين فقط إدارة دعوات أصحاب العمل. يصل أصحاب العمل إلى البوابة على /dashboard بعد قبول الدعوة وتأكيد بريدهم الإلكتروني. تظهر ملفات المرشحين لأصحاب العمل فقط عندما يُفعّل العميل حالة الانفتاح على العمل.",

  // Admin hiring marketplace oversight (ADR 0017)
  "admin.docs.hiring.title": "الإشراف على سوق التوظيف",
  "admin.docs.hiring.summary":
    "اطّلع على كل إعلان وظيفي وتفاعل مع المرشحين وحالة تعارف على المنصة، وأشرف على الإعلانات، وعلّق على التعيينات.",
  "admin.docs.hiring.s1Title": "راقب القمع",
  "admin.docs.hiring.s1Text":
    "تعرض نظرة التوظيف على /dashboard/hiring/overview أعداد أصحاب العمل وإعلانات الوظائف والمرشحين المنفتحين على العمل، وقمع التعارف مع معدلات التحويل، والنشاط الأخير. استخدمها كأساس أدلّة لمحادثات التسعير المستقبلية — لا يتم فرض أي دفع.",
  "admin.docs.hiring.s2Title": "أشرف على إعلانات الوظائف",
  "admin.docs.hiring.s2Text":
    "في /dashboard/hiring/job-posts تُدرج إعلانات جميع أصحاب العمل. افتح إعلانًا لإيقافه مؤقتًا أو إغلاقه، أو علّمه للمراجعة بملاحظة داخلية فقط. لا تُحذف الإعلانات من هذه الشاشة أبدًا، ولا يُشعَر صاحب العمل بالتعليم في هذه المرحلة. يعرض زر تقرير القيمة ما يستفيده صاحب العمل من حضوره.",
  "admin.docs.hiring.s3Title": "راجع المرشحين (مسجَّل)",
  "admin.docs.hiring.s3Text":
    "في /dashboard/hiring/candidates تبحث في نفس مجموعة المرشحين المنفتحين على العمل التي يراها أصحاب العمل، وتفتح عرض 360° مع سجل التعارف الكامل. يُسجَّل كل بحث وكل فتح ملف في سجل التدقيق. لا يظهر البريد الإلكتروني والهاتف هنا أبدًا — يبقيان في دليل المستخدمين.",
  "admin.docs.hiring.s4Title": "حل حالات التعارف والتعيينات",
  "admin.docs.hiring.s4Text":
    "في /dashboard/hiring/introductions تُدرج كل حالات التعارف لدى جميع أصحاب العمل مع حالتها. افتح واحدة للاطلاع على السجل الكامل وسياق الرسائل لحل النزاعات. يمكن للمسؤولين الفائقين إضافة ملاحظة مسؤول على تعيين، مثل التحقق هاتفيًا مع صاحب العمل. لا تظهر ملاحظات صاحب العمل الخاصة أبدًا.",
  "admin.docs.hiring.note":
    "يقتصر الوصول إلى شاشات سوق التوظيف على المسؤولين والمسؤولين الفائقين؛ وملاحظات التعيينات للمسؤولين الفائقين فقط. لا تزال رؤية المرشحين تتطلب موافقة العميل على الانفتاح على العمل، تمامًا كما هو الحال لأصحاب العمل. يبقى إنشاء الوظائف من جانب أصحاب العمل — يشرف المسؤولون فقط.",

  "admin.hiring.common.allStatuses": "كل الحالات",
  "admin.hiring.common.actions": "إجراءات",

  "admin.hiring.overview.title": "سوق التوظيف",
  "admin.hiring.overview.subtitle":
    "كل إعلان وظيفي ودعوة وتفاعل مع المرشحين والتعارف على المنصة — وأداء السوق.",
  "admin.hiring.overview.statActiveEmployers": "أصحاب العمل",
  "admin.hiring.overview.statVerifiedHint": "{count} موثّق",
  "admin.hiring.overview.statActiveJobPosts": "إعلانات وظيفية نشطة",
  "admin.hiring.overview.statTotalHint": "{count} الإجمالي",
  "admin.hiring.overview.statOptedInCandidates": "مرشحون منفتحون على العمل",
  "admin.hiring.overview.statIntroductions30d": "التعارف (30 يومًا)",
  "admin.hiring.overview.statHires30d": "التعيينات (30 يومًا)",
  "admin.hiring.overview.funnelTitle": "قمع التعارف",
  "admin.hiring.overview.funnelHint":
    "كل حالات التعارف على المنصة حسب الحالة الحالية. معدلات التحويل هي أساس الأدلة لقرارات التسعير المستقبلية — لا يتم فرض أي دفع.",
  "admin.hiring.overview.funnelAcceptRate": "{value}٪ وصل إلى القبول",
  "admin.hiring.overview.funnelConversationRate": "{value}٪ وصل إلى محادثة",
  "admin.hiring.overview.funnelHireRate": "{value}٪ تم تعيينهم",
  "admin.hiring.overview.funnelTotal": "{count} حالة تعارف الإجمالي",
  "admin.hiring.overview.activityTitle": "النشاط الأخير",
  "admin.hiring.overview.colActivity": "النشاط",
  "admin.hiring.overview.colDetail": "التفاصيل",
  "admin.hiring.overview.colDate": "التاريخ",
  "admin.hiring.overview.activity.invite_accepted": "تم قبول الدعوة",
  "admin.hiring.overview.activity.job_post_created": "تم إنشاء إعلان وظيفي",
  "admin.hiring.overview.activity.introduction": "تعارف",
  "admin.hiring.overview.activity.hired": "تعيين",
  "admin.hiring.overview.emptyTitle": "لا يوجد نشاط توظيف بعد",
  "admin.hiring.overview.emptyBody":
    "ادعُ صاحب عمل لبدء السوق — ستظهر إعلانات الوظائف والمرشحون وحالات التعارف هنا.",
  "admin.hiring.overview.emptyCta": "افتح مركز الدعوات",

  "admin.hiring.jobPosts.title": "الإشراف على إعلانات الوظائف",
  "admin.hiring.jobPosts.subtitle":
    "كل إعلانات الوظائف لدى جميع أصحاب العمل. الإشراف على الحالة فقط — لا تُحذف الإعلانات أبدًا.",
  "admin.hiring.jobPosts.searchLabel": "بحث",
  "admin.hiring.jobPosts.searchPlaceholder": "ابحث في العنوان أو الوصف…",
  "admin.hiring.jobPosts.filterStatus": "الحالة",
  "admin.hiring.jobPosts.listTitle": "كل إعلانات الوظائف",
  "admin.hiring.jobPosts.listHint": "{count} إعلان وظيفي",
  "admin.hiring.jobPosts.emptyTitle": "لم يتم العثور على إعلانات",
  "admin.hiring.jobPosts.emptyBody":
    "لا توجد إعلانات تطابق هذه العوامل. ينشئ أصحاب العمل الإعلانات من بوابتهم الخاصة.",
  "admin.hiring.jobPosts.colEmployer": "صاحب العمل",
  "admin.hiring.jobPosts.colModeration": "الإشراف",
  "admin.hiring.jobPosts.flagged": "معلَّم للمراجعة",
  "admin.hiring.jobPosts.valueReport": "تقرير القيمة",
  "admin.hiring.jobPosts.detailTitle": "إعلان وظيفي",
  "admin.hiring.jobPosts.employmentType.full_time": "دوام كامل",
  "admin.hiring.jobPosts.employmentType.part_time": "دوام جزئي",
  "admin.hiring.jobPosts.employmentType.contract": "عقد",
  "admin.hiring.jobPosts.employmentType.internship": "تدريب",
  "admin.hiring.jobPosts.employmentType.ausbildung": "تكوين مهني",
  "admin.hiring.jobPosts.location": "الموقع",
  "admin.hiring.jobPosts.category": "الفئة",
  "admin.hiring.jobPosts.languageRequirements": "متطلبات اللغة",
  "admin.hiring.jobPosts.german": "الألمانية",
  "admin.hiring.jobPosts.english": "الإنجليزية",
  "admin.hiring.jobPosts.created": "أُنشئ",
  "admin.hiring.jobPosts.moderationNote": "ملاحظة المسؤول",
  "admin.hiring.jobPosts.introductionsTitle": "حالات التعارف المرتبطة بهذا الإعلان",
  "admin.hiring.jobPosts.noIntroductions": "لا توجد حالات تعارف مرتبطة بهذا الإعلان بعد.",
  "admin.hiring.jobPosts.moderationTitle": "الإشراف",
  "admin.hiring.jobPosts.pause": "إيقاف مؤقت",
  "admin.hiring.jobPosts.close": "إغلاق",
  "admin.hiring.jobPosts.flag": "تعليم للمراجعة",
  "admin.hiring.jobPosts.unflag": "إزالة التعليم",
  "admin.hiring.jobPosts.flagNoteLabel": "ملاحظة للتعليم (اختيارية)",
  "admin.hiring.jobPosts.flagNoteHint":
    "مرئية للمسؤولين فقط. لا يتم إشعار صاحب العمل في هذه المرحلة.",
  "admin.hiring.jobPosts.flagNotePlaceholder": "مثال: نطاق الراتب غير واقعي",
  "admin.hiring.jobPosts.moderationHint":
    "يغيّر الإشراف حالة الإعلان أو يضيف تعليمًا داخليًا فقط. لا تُحذف إعلانات الوظائف من هذه الشاشة أبدًا.",
  "admin.hiring.jobPosts.moderated.pause": "تم إيقاف الإعلان مؤقتًا",
  "admin.hiring.jobPosts.moderated.close": "تم إغلاق الإعلان",
  "admin.hiring.jobPosts.moderated.flag": "تم تعليم الإعلان للمراجعة",
  "admin.hiring.jobPosts.moderated.unflag": "تمت إزالة التعليم",

  "admin.hiring.valueReport.title": "تقرير قيمة صاحب العمل",
  "admin.hiring.valueReport.memberSince": "عضو منذ",
  "admin.hiring.valueReport.metric.activeJobPosts": "إعلانات نشطة",
  "admin.hiring.valueReport.metric.candidatesReached": "مرشحون تم الوصول إليهم",
  "admin.hiring.valueReport.metric.totalIntroductions": "حالات تعارف",
  "admin.hiring.valueReport.metric.responseRate": "معدل الاستجابة",
  "admin.hiring.valueReport.metric.conversationsOpened": "محادثات فُتحت",
  "admin.hiring.valueReport.metric.hires": "تعيينات",
  "admin.hiring.valueReport.noIntroductionsYet":
    "لا توجد حالات تعارف بعد — أول حالة تبدأ العد.",
  "admin.hiring.valueReport.timeToFirst":
    "وصلت أول حالة تعارف بعد {days} يومًا من الانضمام.",
  "admin.hiring.valueReport.hint":
    "محسوبة من نشاط صاحب العمل نفسه. استخدمها في محادثات التجديد — لا تُفرض أي رسوم.",

  "admin.hiring.candidates.title": "الإشراف على المرشحين",
  "admin.hiring.candidates.subtitle":
    "ابحث في نفس مجموعة المرشحين المنفتحين على العمل التي يراها أصحاب العمل. لا تظهر بيانات الاتصال هنا أبدًا.",
  "admin.hiring.candidates.searchLabel": "بحث",
  "admin.hiring.candidates.minIntroductions": "تم التواصل معهم من أصحاب عمل",
  "admin.hiring.candidates.minIntroductionsOption": "ما لا يقل عن {count}",
  "admin.hiring.candidates.germanShort": "DE",
  "admin.hiring.candidates.englishShort": "EN",
  "admin.hiring.candidates.view360": "افتح عرض 360°",
  "admin.hiring.candidates.auditNote":
    "يتم تسجيل الوصول: كل بحث وكل فتح لملف شخصي يُسجَّل في سجل التدقيق للثقة والأمان.",

  "admin.hiring.candidateDetail.title": "ملف المرشح 360°",
  "admin.hiring.candidateDetail.backToSearch": "العودة إلى بحث المرشحين",
  "admin.hiring.candidateDetail.profileTitle": "الملف الشخصي",
  "admin.hiring.candidateDetail.factBackground": "الخلفية",
  "admin.hiring.candidateDetail.factObjective": "الهدف",
  "admin.hiring.candidateDetail.factReadiness": "الجاهزية",
  "admin.hiring.candidateDetail.factGerman": "الألمانية",
  "admin.hiring.candidateDetail.factEnglish": "الإنجليزية",
  "admin.hiring.candidateDetail.factCity": "المدينة",
  "admin.hiring.candidateDetail.factNationality": "الجنسية",
  "admin.hiring.candidateDetail.factResidence": "بلد الإقامة",
  "admin.hiring.candidateDetail.factOptedInSince": "منفتح على العمل منذ",
  "admin.hiring.candidateDetail.minimisationNote":
    "هذا هو نفس الملف المختصر الذي يراه أصحاب العمل. يبقى البريد الإلكتروني والهاتف في دليل المستخدمين بضوابط وصول خاصة.",
  "admin.hiring.candidateDetail.introductionsTitle": "سجل التعارف",
  "admin.hiring.candidateDetail.introductionsHint":
    "كل حالة تعارف تخص هذا المرشح — من تواصل معه، وماذا حدث.",
  "admin.hiring.candidateDetail.noIntroductionsTitle": "لا توجد حالات تعارف بعد",
  "admin.hiring.candidateDetail.noIntroductionsBody":
    "لم يتواصل أي صاحب عمل مع هذا المرشح عبر المنصة.",
  "admin.hiring.candidateDetail.colEmployer": "صاحب العمل",
  "admin.hiring.candidateDetail.colSource": "المصدر",
  "admin.hiring.candidateDetail.auditNote":
    "تم تسجيل فتح هذا الملف في سجل التدقيق.",

  "admin.hiring.introductions.title": "خط أنابيب التعارف",
  "admin.hiring.introductions.subtitle":
    "كل حالات التعارف لدى جميع أصحاب العمل — لحل النزاعات والثقة والأمان وتأكيد التعيينات.",
  "admin.hiring.introductions.filterAria": "تصفية حسب الحالة",
  "admin.hiring.introductions.listTitle": "كل حالات التعارف",
  "admin.hiring.introductions.listHint": "{count} حالة تعارف",
  "admin.hiring.introductions.emptyTitle": "لم يتم العثور على حالات تعارف",
  "admin.hiring.introductions.emptyBody":
    "لا توجد حالات تعارف تطابق هذا العامل. تظهر حالات التعارف هنا عندما يتواصل أصحاب العمل مع المرشحين.",
  "admin.hiring.introductions.colEmployer": "صاحب العمل",
  "admin.hiring.introductions.colSource": "المصدر",
  "admin.hiring.introductions.source.contact_request": "طلب تواصل",
  "admin.hiring.introductions.source.direct_message": "رسالة مباشرة",
  "admin.hiring.introductions.hasNote": "تحتوي على ملاحظة مسؤول",
  "admin.hiring.introductions.detailTitle": "حالة تعارف",
  "admin.hiring.introductions.feeStatus.none": "بدون رسوم",
  "admin.hiring.introductions.feeStatus.pending": "الرسوم قيد الانتظار",
  "admin.hiring.introductions.feeStatus.invoiced": "تمت الفوترة",
  "admin.hiring.introductions.feeStatus.paid": "مدفوعة",
  "admin.hiring.introductions.feeStatus.waived": "معفاة",
  "admin.hiring.introductions.messageTitle": "الرسالة الأولى",
  "admin.hiring.introductions.privacyNote":
    "لا تظهر ملاحظات صاحب العمل الخاصة هنا أبدًا — يعتمد حل النزاعات على سجل المحادثات وليس الملاحظات الخاصة. لا يتم فرض أي دفع.",
  "admin.hiring.introductions.noteLabel": "ملاحظة المسؤول (للمسؤول الفائق فقط)",
  "admin.hiring.introductions.noteHint":
    "مثال: تم التحقق هاتفيًا مع صاحب العمل. مرئية للمسؤولين فقط — بذرة سير عمل الفوترة المستقبلية.",
  "admin.hiring.introductions.notePlaceholder": "أضف ملاحظة إشرافية…",
  "admin.hiring.introductions.saveNote": "حفظ الملاحظة",
  "admin.hiring.introductions.noteSaved": "تم حفظ الملاحظة",

  // Invite centre extensions (ADR 0017 D3)
  "admin.employerInvites.funnelAria": "قمع حالات الدعوات",
  "admin.employerInvites.modeAria": "وضع الدعوة",
  "admin.employerInvites.modeSingle": "دعوة فردية",
  "admin.employerInvites.modeBulk": "دعوة جماعية",
  "admin.employerInvites.bulkEmails": "عناوين البريد الإلكتروني",
  "admin.employerInvites.bulkEmailsHint": "بريد إلكتروني واحد في كل سطر، حتى 100 في المرة الواحدة.",
  "admin.employerInvites.bulkEmailsPlaceholder": "first@company.com\nsecond@company.com",
  "admin.employerInvites.personalisedMessage": "ملاحظة شخصية (اختيارية)",
  "admin.employerInvites.personalisedMessageHint":
    "تُدرج في بريد الدعوة فوق رابط التسجيل.",
  "admin.employerInvites.personalisedMessagePlaceholder":
    "مثال: قابلناك في ملتقى التوظيف في برلين — أهلًا بك!",
  "admin.employerInvites.autoVerify": "توثيق صاحب العمل عند الانضمام",
  "admin.employerInvites.autoVerifyHint":
    "عند التفعيل، يُعتَمد صاحب العمل موثَّقًا عند قبول الدعوة — تُحتسب دعوة المسؤول كتوثيق.",
  "admin.employerInvites.createBulk": "إنشاء روابط الدعوات",
  "admin.employerInvites.bulkDone": "تم إنشاء {count} دعوات",
  "admin.employerInvites.bulkResultsTitle": "النتائج",
  "admin.employerInvites.bulkStatus.created": "تم الإنشاء",
  "admin.employerInvites.bulkStatus.skipped-duplicate": "تم التخطي — موجود مسبقًا",
  "admin.employerInvites.bulkStatus.failed": "فشل",
};

export default messages;
