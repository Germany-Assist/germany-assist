const messages = {
  "admin.safety.title": "الثقة والأمان",
  "admin.safety.tabs.signals": "موجز الإشارات",
  "admin.safety.tabs.risk": "لوحة المخاطر",
  "admin.safety.tabs.providers": "مخاطر مقدمي الخدمات",
  "admin.safety.tabs.rules": "قواعد التنبيه",

  "admin.safety.common.loading": "جارٍ تحميل بيانات الثقة والأمان…",
  "admin.safety.common.riskScore": "درجة المخاطر",

  "admin.safety.signalType.contact_share": "مشاركة بيانات الاتصال",
  "admin.safety.signalType.payment_steering": "لغة توجيه الدفع",
  "admin.safety.signalType.cancellation_after_chat": "إلغاء بعد محادثة",
  "admin.safety.signalType.review_burst": "اندفاع التقييمات",
  "admin.safety.signalType.velocity_anomaly": "شذوذ في السرعة",
  "admin.safety.signalType.multi_account": "احتمال تعدد الحسابات",
  "admin.safety.signalType.chargeback_spike": "نشاط استرداد المدفوعات",
  "admin.safety.signalType.self_dealing": "احتمال تعامل ذاتي",

  "admin.safety.severity.low": "منخفضة",
  "admin.safety.severity.medium": "متوسطة",
  "admin.safety.severity.high": "عالية",
  "admin.safety.severity.critical": "حرجة",

  "admin.safety.status.open": "مفتوحة",
  "admin.safety.status.reviewing": "قيد المراجعة",
  "admin.safety.status.dismissed": "مرفوضة",
  "admin.safety.status.confirmed": "مؤكدة",
  "admin.safety.status.escalated": "مُصعّدة",

  "admin.safety.actions.review": "مراجعة",
  "admin.safety.actions.confirm": "تأكيد",
  "admin.safety.actions.escalate": "تصعيد",
  "admin.safety.actions.dismiss": "رفض",

  "admin.safety.signals.title": "موجز الإشارات",
  "admin.safety.signals.subtitle":
    "كل إشارة نشاط مشبوه تم رصدها، الأحدث أولًا. تخزن الإشارات المراجع والبيانات الوصفية المحسوبة فقط — وليس محتوى الرسائل أبدًا.",
  "admin.safety.signals.filterType": "نوع الإشارة",
  "admin.safety.signals.filterSeverity": "الخطورة",
  "admin.safety.signals.filterStatus": "الحالة",
  "admin.safety.signals.clearFilters": "مسح عوامل التصفية",
  "admin.safety.signals.emptyTitle": "لا توجد إشارات تطابق عوامل التصفية هذه",
  "admin.safety.signals.emptyDescription":
    "تظهر الإشارات الجديدة هنا تلقائيًا عند تشغيل الكشف. امسح عوامل التصفية لعرض الكل.",
  "admin.safety.signals.entityLine": "{entityType} #{entityId}",
  "admin.safety.signals.kindLine": "الفئة: {kind}",
  "admin.safety.signals.statusUpdated": "تم تحديث حالة الإشارة.",
  "admin.safety.signals.actionError": "تعذر تحديث الإشارة.",
  "admin.safety.signals.paginationLabel": "صفحات الإشارات",

  "admin.safety.risk.title": "لوحة المخاطر",
  "admin.safety.risk.subtitle":
    "المخاطر المجمعة لمقدمي الخدمات والمستخدمين، تُعاد حسابها كل 6 ساعات من الإشارات النشطة.",
  "admin.safety.risk.openSignals": "الإشارات المفتوحة",
  "admin.safety.risk.openSignalsHint": "بانتظار مراجعة المسؤول",
  "admin.safety.risk.flaggedProviders": "مقدمو خدمات مُعلَّمون",
  "admin.safety.risk.flaggedProvidersHint": "بدرجة مخاطر نشطة",
  "admin.safety.risk.flaggedUsers": "مستخدمون مُعلَّمون",
  "admin.safety.risk.flaggedUsersHint": "بدرجة مخاطر نشطة",
  "admin.safety.risk.signals30d": "الإشارات (30 يومًا)",
  "admin.safety.risk.signals30dHint": "كل درجات الخطورة وكل الحالات",
  "admin.safety.risk.topProviders": "أعلى مقدمي الخدمات خطورة",
  "admin.safety.risk.topProvidersHint":
    "اختر مقدم خدمة لفتح ملف المخاطر الخاص به.",
  "admin.safety.risk.noFlaggedProviders":
    "لا يحمل أي مقدم خدمة درجة مخاطر حاليًا.",
  "admin.safety.risk.topUsers": "أعلى المستخدمين خطورة",
  "admin.safety.risk.topUsersHint":
    "الحسابات ذات أعلى وزن إشارات نشط.",
  "admin.safety.risk.noFlaggedUsers": "لا يحمل أي مستخدم درجة مخاطر حاليًا.",
  "admin.safety.risk.providerFallback": "مقدم الخدمة #{id}",
  "admin.safety.risk.userFallback": "المستخدم #{id}",
  "admin.safety.risk.signalCount": "{count} إشارات نشطة",
  "admin.safety.risk.volumeTrend": "حجم الإشارات (30 يومًا)",
  "admin.safety.risk.volumeTrendHint": "الإشارات المكتشفة يوميًا.",
  "admin.safety.risk.noTrendData": "لا توجد بيانات إشارات في هذه الفترة بعد.",
  "admin.safety.risk.typeDistribution": "أنواع الإشارات (30 يومًا)",
  "admin.safety.risk.typeDistributionHint": "عدد مرات تفعيل كل نوع إشارة.",
  "admin.safety.risk.cancellationLeaderboard": "قائمة معدلات الإلغاء",
  "admin.safety.risk.cancellationLeaderboardHint":
    "مقدمو الخدمات الذين لديهم 5 طلبات على الأقل في آخر 30 يومًا، الأعلى معدل إلغاء أولًا.",
  "admin.safety.risk.noCancellationData":
    "لم يحقق أي مقدم خدمة الحد الأدنى لعدد الطلبات بعد.",
  "admin.safety.risk.cancellationRateLine": "{rate}٪ ({cancelled} من {total})",
  "admin.safety.risk.reviewVelocity": "سرعة التقييمات (24 ساعة)",
  "admin.safety.risk.reviewVelocityHint":
    "مقدمو الخدمات أصحاب أكثر التقييمات في آخر 24 ساعة.",
  "admin.safety.risk.noReviewVelocityData": "لا توجد تقييمات في آخر 24 ساعة.",
  "admin.safety.risk.reviewsIn24h": "{count} تقييمات",
  "admin.safety.risk.enforcementNote":
    "الكشف لا يعلق أو يحذر أي شخص تلقائيًا — تبقى إجراءات التنفيذ قرارًا يدويًا في",
  "admin.safety.risk.enforcementLink": "إدارة مقدمي الخدمات",

  "admin.safety.provider.title": "ملف مخاطر مقدم الخدمة",
  "admin.safety.provider.subtitle":
    "نظرة معمقة على مقدم خدمة واحد: درجة المخاطر المجمعة وسلوك الإلغاء وسرعة التقييمات والحسابات المرتبطة.",
  "admin.safety.provider.searchLabel": "معرّف مقدم الخدمة",
  "admin.safety.provider.searchPlaceholder": "مثال: 42",
  "admin.safety.provider.searchAction": "فتح الملف",
  "admin.safety.provider.emptyTitle": "ابحث عن مقدم خدمة",
  "admin.safety.provider.emptyDescription":
    "أدخل معرّف مقدم خدمة، أو اختر واحدًا من لوحة المخاطر.",
  "admin.safety.provider.notFoundTitle": "مقدم الخدمة غير موجود",
  "admin.safety.provider.unnamed": "مقدم خدمة بلا اسم",
  "admin.safety.provider.verified": "موثّق",
  "admin.safety.provider.manageLink": "إدارة مقدم الخدمة",
  "admin.safety.provider.compositeScore": "درجة المخاطر المجمعة",
  "admin.safety.provider.scoreComputedAt":
    "{count} إشارات نشطة · حُسبت {date}",
  "admin.safety.provider.noRiskScore":
    "لا توجد درجة مخاطر نشطة — يجري الحساب التالي خلال 6 ساعات.",
  "admin.safety.provider.cancellationTitle": "معدل الإلغاء (30 يومًا)",
  "admin.safety.provider.cancellationHint":
    "مقارنة بمتوسط المنصة للفترة نفسها.",
  "admin.safety.provider.cancellationProvider": "مقدم الخدمة هذا",
  "admin.safety.provider.cancellationPlatform": "متوسط المنصة",
  "admin.safety.provider.cancellationCounts":
    "{cancelled} ملغاة من {total} طلبات · {providerCancelled} ألغاها مقدم الخدمة",
  "admin.safety.provider.reviewVelocityTitle": "سرعة التقييمات (14 يومًا)",
  "admin.safety.provider.reviewVelocityHint":
    "التقييمات يوميًا عبر كل الخدمات.",
  "admin.safety.provider.noReviewVelocity": "لا توجد تقييمات في آخر 14 يومًا.",
  "admin.safety.provider.chatCancellationsTitle": "الارتباط بين المحادثة والإلغاء",
  "admin.safety.provider.chatCancellationsHint":
    "طلبات أُلغيت بعد نشاط محادثة بوقت قصير على الطلب نفسه.",
  "admin.safety.provider.noChatCancellations":
    "لا توجد إلغاءات بعد محادثة مسجلة لمقدم الخدمة هذا.",
  "admin.safety.provider.chatCancellationLine":
    "الطلب #{orderId} · {hours} ساعة بعد آخر رسالة",
  "admin.safety.provider.linkedAccountsTitle": "الحسابات المرتبطة",
  "admin.safety.provider.linkedAccountsHint":
    "حسابات شاركت معرّف متصفح مع فريق مقدم الخدمة هذا.",
  "admin.safety.provider.noLinkedAccounts": "لم تُكتشف حسابات مرتبطة.",
  "admin.safety.provider.linkedAccountLine":
    "المستخدم #{userId} · {count} حسابات على المعرّف المشترك",
  "admin.safety.provider.signalsTitle": "الإشارات الأخيرة",
  "admin.safety.provider.signalsHint":
    "إشارات تستهدف مقدم الخدمة مباشرة أو عبر طلباته.",
  "admin.safety.provider.noSignals": "لا توجد إشارات مسجلة لمقدم الخدمة هذا.",

  "admin.safety.rules.title": "قواعد التنبيه",
  "admin.safety.rules.subtitle":
    "اضبط عتبات الكشف دون تغيير الكود. تسري التغييرات على التشغيل المجدول التالي.",
  "admin.safety.rules.emptyTitle": "لا توجد قواعد تنبيه مهيأة.",
  "admin.safety.rules.enabled": "مفعّلة",
  "admin.safety.rules.disabled": "معطّلة",
  "admin.safety.rules.enabledToggle": "مفعّلة",
  "admin.safety.rules.thresholdLabel": "العتبة",
  "admin.safety.rules.thresholdHint.cancellation_rate":
    "نسبة الطلبات الملغاة داخل الفترة.",
  "admin.safety.rules.thresholdHint.post_chat_cancellation_window":
    "الساعات بين آخر رسالة محادثة والإلغاء.",
  "admin.safety.rules.thresholdHint.review_burst":
    "تقييمات مقدم خدمة واحد داخل الفترة.",
  "admin.safety.rules.thresholdHint.signup_to_purchase_velocity":
    "الساعات بين إنشاء الحساب وأول طلب.",
  "admin.safety.rules.thresholdHint.signup_to_review_velocity":
    "الساعات بين إنشاء الحساب وأول تقييم.",
  "admin.safety.rules.thresholdHint.chargeback_threshold":
    "استردادات مدفوعات مقدم خدمة واحد داخل الفترة.",
  "admin.safety.rules.windowLabel": "الفترة (ساعات)",
  "admin.safety.rules.windowHint": "فترة الرجوع هذه القاعدة.",
  "admin.safety.rules.channelsLabel": "الإشعار عبر",
  "admin.safety.rules.channelInApp": "داخل التطبيق",
  "admin.safety.rules.channelEmail": "البريد الإلكتروني",
  "admin.safety.rules.save": "حفظ القاعدة",
  "admin.safety.rules.saved": "تم حفظ القاعدة «{label}».",
  "admin.safety.rules.saveError": "تعذر حفظ القاعدة.",
};

export default messages;
