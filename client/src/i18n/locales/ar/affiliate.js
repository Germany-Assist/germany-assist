const messages = {
  // Role label
  "affiliate.role.affiliate": "شريك",

  // Portal shell / nav
  "affiliate.portal.navAria": "تنقل بوابة الشركاء",
  "affiliate.nav.overview": "نظرة عامة",
  "affiliate.nav.referrals": "الإحالات",
  "affiliate.nav.commissions": "العمولات",
  "affiliate.nav.payouts": "المدفوعات",
  "affiliate.nav.guide": "الدليل",

  // Referral landing (/r/:code)
  "affiliate.referral.checking": "جارٍ التحقق من رابط الإحالة…",
  "affiliate.referral.invalidTitle": "رابط الإحالة هذا غير صالح",
  "affiliate.referral.invalidBody":
    "ربما انتهت صلاحية الرابط أو تم تعطيله. يمكنك مع ذلك تصفح كتالوج الخدمات أو تسجيل الدخول إلى حسابك.",
  "affiliate.referral.browseServices": "تصفح الخدمات",
  "affiliate.referral.signIn": "تسجيل الدخول",

  // Invite-only affiliate signup (/affiliate-signup/:code)
  "affiliate.signup.checking": "جارٍ التحقق من دعوتك…",
  "affiliate.signup.invalidTitle": "هذه الدعوة غير متاحة",
  "affiliate.signup.invalidBody":
    "رابط الدعوة غير صالح أو استُخدم مسبقًا أو تم إلغاؤه. حسابات الشركاء متاحة بالدعوة فقط — تواصل مع فريق Germany Assist إذا كنت تعتقد أن هذا خطأ.",
  "affiliate.signup.eyebrow": "دعوة شريك",
  "affiliate.signup.title": "أنشئ حساب الشريك الخاص بك",
  "affiliate.signup.subtitle":
    "تمت دعوتك إلى برنامج شركاء Germany Assist. اكسب {rate}٪ من كل طلب مكتمل لعملاء يسجلون عبر رابطك الشخصي.",
  "affiliate.signup.firstName": "الاسم الأول",
  "affiliate.signup.lastName": "اسم العائلة",
  "affiliate.signup.email": "البريد الإلكتروني",
  "affiliate.signup.password": "كلمة المرور",
  "affiliate.signup.submit": "إنشاء حساب شريك",
  "affiliate.signup.submitting": "جارٍ إنشاء حسابك…",
  "affiliate.signup.google": "التسجيل عبر Google",
  "affiliate.signup.or": "أو",
  "affiliate.signup.haveAccount": "هل لديك حساب بالفعل؟",
  "affiliate.signup.signIn": "تسجيل الدخول",
  "affiliate.signup.errorGeneric":
    "تعذر إنشاء حسابك. تحقق من بياناتك وحاول مرة أخرى.",
  "affiliate.signup.verifyNotice":
    "تم إنشاء حسابك. تحقق من بريدك الوارد لتأكيد بريدك الإلكتروني، ثم سجّل الدخول لفتح لوحة تحكم الشريك.",
  "affiliate.signup.googleNotice": "حساب الشريك الخاص بك جاهز. تابع إلى لوحة التحكم.",
  "affiliate.signup.continueToDashboard": "تابع إلى لوحة التحكم",
  "affiliate.signup.thresholdNote":
    "تُرسل المدفوعات شهريًا بعد أن يصل رصيدك إلى {minimum}€. ودون ذلك، تُرحَّل أرباحك تلقائيًا.",

  // Portal — overview
  "affiliate.overview.title": "مرحبًا بعودتك، {name}",
  "affiliate.overview.subtitle": "إليك أداء إحالاتك.",
  "affiliate.overview.referralCardTitle": "رابط الإحالة الخاص بك",
  "affiliate.overview.referralCardHint":
    "العملاء الذين يسجلون عبر هذا الرابط يُنسبون إليك مدى الحياة.",
  "affiliate.overview.copyLink": "نسخ الرابط",
  "affiliate.overview.copied": "تم النسخ",
  "affiliate.overview.statPending": "قيد المراجعة",
  "affiliate.overview.statPendingHint": "تقديري، من طلبات ما زالت في فترة المراجعة",
  "affiliate.overview.statPayable": "الرصيد المستحق",
  "affiliate.overview.statPayableHint": "طلبات مكتملة بانتظار الدفعة التالية",
  "affiliate.overview.statPaid": "إجمالي المدفوع",
  "affiliate.overview.statPaidHint": "جميع المدفوعات السابقة",
  "affiliate.overview.statReferrals": "العملاء المُحالون",
  "affiliate.overview.statCompletedOrders": "الطلبات المكتملة",
  "affiliate.overview.statCompletedOrdersHint": "الطلبات المكتملة من إحالاتك",
  "affiliate.overview.recentTitle": "أحدث العمولات",
  "affiliate.overview.viewAll": "عرض كل العمولات",
  "affiliate.overview.emptyTitle": "شارك رابطك لتبدأ الكسب",
  "affiliate.overview.emptyBody":
    "لا توجد إحالات بعد. انسخ رابطك الشخصي وشاركه مع الأشخاص المنتقلين إلى ألمانيا — تكسب {rate}٪ من كل طلب مكتمل يقدمونه.",
  "affiliate.overview.howItWorks": "كيف يعمل",
  "affiliate.overview.step1": "شارك رابط الإحالة الشخصي الخاص بك",
  "affiliate.overview.step2": "يسجل عميل عبر رابطك",
  "affiliate.overview.step3": "تكسب {rate}٪ عند اكتمال طلبه",
  "affiliate.overview.thresholdProgress": "تم الوصول إلى {amount} من {minimum}",
  "affiliate.overview.thresholdHint":
    "تُرسل المدفوعات في الأسبوع الأول من كل شهر بعد أن يصل رصيدك إلى {minimum}. وحتى ذلك الحين، تُرحَّل أرباحك تلقائيًا.",

  // Portal — commissions
  "affiliate.commissions.title": "العمولات",
  "affiliate.commissions.subtitle":
    "كل طلب مكتمل من عملائك المُحالين يكسبك {rate}٪. لا تُعرض أسماء العملاء أبدًا.",
  "affiliate.commissions.filterAll": "الكل",
  "affiliate.commissions.filterPending": "قيد الانتظار",
  "affiliate.commissions.filterPayable": "مستحقة",
  "affiliate.commissions.filterPaid": "مدفوعة",
  "affiliate.commissions.filterClawedBack": "مُلغاة",
  "affiliate.commissions.colDate": "التاريخ",
  "affiliate.commissions.colService": "الخدمة",
  "affiliate.commissions.colOrderAmount": "قيمة الطلب",
  "affiliate.commissions.colCommission": "العمولة",
  "affiliate.commissions.colStatus": "الحالة",
  "affiliate.commissions.empty":
    "لا توجد عمولات تطابق هذا التصفية بعد. تظهر العمولات هنا عند اكتمال طلب أحد عملائك المُحالين.",
  "affiliate.commissions.privacyNote":
    "لأسباب الخصوصية، ترى عنوان الخدمة فقط — وليس أسماء العملاء أو بيانات اتصالهم أبدًا.",

  // Portal — referrals (ADR 0018 D1)
  "affiliate.referrals.title": "إحالاتك",
  "affiliate.referrals.subtitle":
    "الأشخاص الذين انضموا إلى Germany Assist عبر رابطك. لا يتم عرض الأسماء أو بيانات الاتصال أبدًا.",
  "affiliate.referrals.summarySignups": "إجمالي التسجيلات",
  "affiliate.referrals.summaryOrders": "الطلبات المقدمة",
  "affiliate.referrals.summaryCompleted": "الطلبات المكتملة",
  "affiliate.referrals.summaryConversion": "معدل التحويل",
  "affiliate.referrals.listTitle": "نشاط الإحالات",
  "affiliate.referrals.privacyNote": "مجهول الهوية بالتصميم — بدون أسماء أو رسائل بريد إلكتروني.",
  "affiliate.referrals.colSignedUp": "تاريخ التسجيل",
  "affiliate.referrals.colOrders": "الطلبات",
  "affiliate.referrals.colCompleted": "مكتملة",
  "affiliate.referrals.colCommission": "العمولة",
  "affiliate.referrals.colStatus": "الحالة",
  "affiliate.referrals.status.active": "نشط",
  "affiliate.referrals.status.signed_up": "مسجل",
  "affiliate.referrals.emptyTitle": "لا توجد إحالات بعد",
  "affiliate.referrals.emptyBody":
    "شارك رابطك لرؤية إحالاتك هنا. ستحصل على إشعار في كل مرة يسجل فيها شخص ما.",
  "affiliate.referrals.timeToday": "اليوم",
  "affiliate.referrals.timeYesterday": "أمس",
  "affiliate.referrals.timeDaysAgo": "منذ {count} أيام",
  "affiliate.referrals.timeWeeksAgo": "منذ {count} أسابيع",
  "affiliate.referrals.timeMonthsAgo": "منذ {count} أشهر",
  "affiliate.referrals.timeYearsAgo": "منذ {count} سنوات",

  // Portal — payouts
  "affiliate.payouts.title": "المدفوعات",
  "affiliate.payouts.subtitle":
    "بياناتك البنكية وسجل مدفوعاتك الشهرية. المدفوعات تلقائية — ولا يمكنك طلب دفع مبكر.",
  "affiliate.payouts.thresholdTitle": "حد الدفع",
  "affiliate.payouts.thresholdBody":
    "تُرسل المدفوعات في الأسبوع الأول من كل شهر بعد أن يصل رصيدك إلى {minimum}. وحتى ذلك الحين تُرحَّل أرباحك تلقائيًا من شهر إلى شهر — لا يضيع شيء.",
  "affiliate.payouts.progressLabel": "تم الوصول إلى {amount} من {minimum}",
  "affiliate.payouts.methodTitle": "طريقة الدفع",
  "affiliate.payouts.methodHint":
    "تُرسل المدفوعات عبر تحويل بنكي SEPA. أضف IBAN من منطقة SEPA لاستلام أموالك.",
  "affiliate.payouts.bank": "اسم البنك",
  "affiliate.payouts.iban": "IBAN",
  "affiliate.payouts.holder": "صاحب الحساب",
  "affiliate.payouts.save": "حفظ البيانات البنكية",
  "affiliate.payouts.saving": "جارٍ الحفظ…",
  "affiliate.payouts.saved": "تم حفظ البيانات البنكية.",
  "affiliate.payouts.sepaNote":
    "الإصدار الأول يدعم فقط حسابات IBAN من منطقة SEPA. المدفوعات الدولية (SWIFT) ستليها لاحقًا.",
  "affiliate.payouts.historyTitle": "سجل المدفوعات",
  "affiliate.payouts.colPeriod": "الفترة",
  "affiliate.payouts.colAmount": "المبلغ",
  "affiliate.payouts.colStatus": "الحالة",
  "affiliate.payouts.colReference": "المرجع",
  "affiliate.payouts.colDate": "التاريخ",
  "affiliate.payouts.emptyHistory":
    "لا توجد مدفوعات بعد. تظهر أول دفعة هنا بعد أن يصل رصيدك إلى {minimum}.",

  // Portal — guide
  "affiliate.guide.title": "دليل الشريك",
  "affiliate.guide.subtitle": "كيف يعمل برنامج الشركاء، بعبارات بسيطة.",
  "affiliate.guide.section1Title": "كيف يعمل نسب الإحالة",
  "affiliate.guide.section1Body":
    "رابطك الشخصي (germany-assist.com/r/<code>) يخزّن ملف تعريف ارتباط لأول تفاعل لمدة 30 يومًا. عند تسجيل عميل عبره، يُنسب إليك — الرابط الأول هو الذي يُحتسب ولا تُستبدل النسبة أبدًا. لا تُنسب الحسابات الموجودة بأثر رجعي.",
  "affiliate.guide.section2Title": "متى تكسب",
  "affiliate.guide.section2Body":
    "تكسب {rate}٪ من إجمالي مبلغ الطلب عن كل طلب مكتمل من عملائك المُحالين — مدى حياة النسبة، وليس الطلب الأول فقط. يكتمل الطلب بعد انقضاء فترة المراجعة البالغة 14 يومًا دون نزاع، وهي اللحظة نفسها التي يصبح فيها مقدمو الخدمة مستحقين للدفع.",
  "affiliate.guide.section3Title": "حد الدفع والترحيل",
  "affiliate.guide.section3Body":
    "لا تُرسل أموال حتى يصل رصيدك إلى {minimum}. ودون الحد، تُرحَّل أرباحك تلقائيًا من شهر إلى شهر. وعند بلوغه، تُجمَّع المدفوعات في بداية الشهر التالي وتُرسل بعد موافقة المسؤول.",
  "affiliate.guide.section4Title": "المبالغ المستردة والإلغاءات",
  "affiliate.guide.section4Body":
    "إذا استُرد مبلغ طلب بعد إنشاء عمولتك، تُعكس العمولة (تُلغى) وتظهر بصفتها «مُلغاة» في قائمة عمولاتك.",
  "affiliate.guide.section5Title": "البيانات البنكية ومنطقة SEPA",
  "affiliate.guide.section5Body":
    "تتطلب المدفوعات حساب IBAN من منطقة SEPA. لا يمكن للشركاء خارج منطقة SEPA استلام مدفوعات في الإصدار الأول؛ والتحويلات الدولية ميزة مخططة لاحقًا. بياناتك البنكية لا يراها سوى أنت ومسؤولو المنصة.",
  "affiliate.guide.section6Title": "الإحالات والإشعارات",
  "affiliate.guide.section6Body":
    "تعرض صفحة الإحالات جميع من سجلوا عبر رابطك — وقت التسجيل والطلبات المقدمة والعمولة المكتسبة. لا يتم عرض الأسماء أو بيانات الاتصال أبدًا. تصلك رسالة بريد إلكتروني وإشعار داخل التطبيق في كل مرة يسجل فيها شخص عبر رابطك. عند مشاركة رابطك على وسائل التواصل الاجتماعي، تظهر صورة معاينة احترافية لـ Germany Assist.",

  // Status badges
  "affiliate.status.pending": "قيد الانتظار",
  "affiliate.status.payable": "مستحقة",
  "affiliate.status.paid": "مدفوعة",
  "affiliate.status.clawed_back": "مُلغاة",
  "affiliate.status.active": "نشط",
  "affiliate.status.suspended": "موقوف",
  "affiliate.status.terminated": "منتهٍ",
  "affiliate.status.skipped": "معلّقة",
  "affiliate.status.failed": "فاشلة",
  "affiliate.status.processing": "قيد المعالجة",
  "affiliate.status.revoked": "مُلغاة",
  "affiliate.status.accepted": "مقبولة",

  // Admin — /dashboard/affiliates
  "affiliate.admin.title": "الشركاء",
  "affiliate.admin.subtitle":
    "شركاء الإحالة بالدعوة فقط، وعمولاتهم ودفعاتهم الشهرية.",
  "affiliate.admin.tabAffiliates": "الشركاء",
  "affiliate.admin.tabBatches": "دفعات المدفوعات",
  "affiliate.admin.tabInvites": "روابط الدعوة",
  "affiliate.admin.colName": "الاسم",
  "affiliate.admin.colEmail": "البريد الإلكتروني",
  "affiliate.admin.colReferralCode": "رمز الإحالة",
  "affiliate.admin.colStatus": "الحالة",
  "affiliate.admin.colReferrals": "الإحالات",
  "affiliate.admin.colLifetime": "إجمالي العمولات",
  "affiliate.admin.colBalance": "الرصيد المستحق",
  "affiliate.admin.colRate": "النسبة",
  "affiliate.admin.colPeriod": "الفترة",
  "affiliate.admin.colAmount": "المبلغ",
  "affiliate.admin.colReference": "المرجع",
  "affiliate.admin.colAffiliate": "الشريك",
  "affiliate.admin.colDate": "التاريخ",
  "affiliate.admin.colCode": "رمز الدعوة",
  "affiliate.admin.colCreated": "أُنشئت",
  "affiliate.admin.filterAll": "الكل",
  "affiliate.admin.filterActive": "نشط",
  "affiliate.admin.filterSuspended": "موقوف",
  "affiliate.admin.filterTerminated": "منتهٍ",
  "affiliate.admin.emptyAffiliates":
    "لا يوجد شركاء بعد. أنشئ رابط دعوة لإضافة أول شريك.",
  "affiliate.admin.emptyBatches":
    "لا توجد دفعات بعد. تُنشأ الدفعات تلقائيًا في اليوم الأول من كل شهر.",
  "affiliate.admin.emptyInvites": "لا توجد روابط دعوة بعد.",
  "affiliate.admin.detailTitle": "تفاصيل الشريك",
  "affiliate.admin.referralsTitle": "العملاء المُحالون",
  "affiliate.admin.commissionsTitle": "سجل العمولات",
  "affiliate.admin.batchesTitle": "دفعات المدفوعات",
  "affiliate.admin.payoutMethodTitle": "طريقة الدفع",
  "affiliate.admin.noPayoutMethod": "لا توجد بيانات بنكية مسجلة.",
  "affiliate.admin.actionSuspend": "إيقاف",
  "affiliate.admin.actionReactivate": "إعادة تنشيط",
  "affiliate.admin.actionTerminate": "إنهاء",
  "affiliate.admin.statusUpdated": "تم تحديث حالة الشريك.",
  "affiliate.admin.markPaid": "تحديد كمدفوعة",
  "affiliate.admin.markFailed": "تحديد كفاشلة",
  "affiliate.admin.reference": "مرجع التحويل البنكي",
  "affiliate.admin.referenceRequired": "مرجع التحويل البنكي مطلوب.",
  "affiliate.admin.adminNote": "ملاحظة المسؤول",
  "affiliate.admin.noteRequired": "الملاحظة مطلوبة عند تحديد دفعة كفاشلة.",
  "affiliate.admin.batchUpdated": "تم تحديث دفعة المدفوعات.",
  "affiliate.admin.inviteTitle": "إنشاء رابط دعوة",
  "affiliate.admin.inviteHint":
    "روابط الدعوة هي الطريقة الوحيدة لإنشاء حساب شريك. البرنامج غير مُعلن عنه علنًا.",
  "affiliate.admin.inviteEmail": "البريد الإلكتروني (اختياري — دعوة موجهة)",
  "affiliate.admin.inviteRate": "تجاوز نسبة العمولة (الافتراضي 1٪)",
  "affiliate.admin.inviteGenerate": "إنشاء دعوة",
  "affiliate.admin.inviteGenerating": "جارٍ الإنشاء…",
  "affiliate.admin.inviteCreated": "تم إنشاء رابط الدعوة.",
  "affiliate.admin.inviteCopy": "نسخ رابط التسجيل",
  "affiliate.admin.inviteCopied": "تم النسخ",
  "affiliate.admin.inviteRevoke": "إلغاء",
  "affiliate.admin.inviteRevoked": "تم إلغاء الدعوة.",
  "affiliate.admin.superOnlyNote":
    "روابط الدعوة وتغييرات حالة الشركاء مقصورة على المسؤولين الأعلى.",
  "affiliate.admin.closeDetail": "إغلاق التفاصيل",
};

export default messages;
