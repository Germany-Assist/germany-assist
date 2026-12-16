const messages = {
  // Shared header and inputs
  "auth.header.homeLabel": "Germany Assist — الصفحة الرئيسية",
  "auth.emailPlaceholder": "you@example.com",

  // Sign-in header
  "auth.signinHeader.newHere": "أول مرة هنا؟",
  "auth.signinHeader.createAccount": "إنشاء حساب",

  // Sign-up header
  "auth.signupHeader.alreadyHave": "لديك حساب بالفعل؟",
  "auth.signupHeader.signIn": "تسجيل الدخول",

  // Sign-up progress shell
  "auth.progress.label": "تقدّم إنشاء الحساب",
  "auth.progress.open": "فتح قائمة تقدّم إنشاء الحساب",
  "auth.progress.close": "إغلاق قائمة تقدّم إنشاء الحساب",
  "auth.progress.stepOf": "الخطوة {current} من {total}",
  "auth.progress.mobileLabel": "الخطوة {current} من {total}: {label}",

  // Sign-up sidebar
  "auth.sidebar.title": "أنشئ حسابك",
  "auth.sidebar.subtitle": "بوابتك الموثوقة والموثّقة إلى الفرص في ألمانيا.",
  "auth.sidebar.quickQuestions": "أسئلة سريعة",
  "auth.sidebar.quickQuestionsSub": "سؤالان لتحديد مسارك",
  "auth.sidebar.basicInfo": "المعلومات الأساسية",
  "auth.sidebar.basicInfoSub": "الاسم والبريد الإلكتروني وكلمة المرور",
  "auth.sidebar.additionalInfo": "معلومات إضافية",
  "auth.sidebar.additionalInfoSub": "الموقع والمستندات (اختياري)",
  "auth.sidebar.verification": "التحقق",
  "auth.sidebar.verificationSub": "أكّد بريدك الإلكتروني",
  "auth.sidebar.escrow": "الدفع محمي حتى تأكيد التسليم",
  "auth.sidebar.verifiedProviders": "مراجعة يدوية لمستندات التحقق",
  "auth.sidebar.freeRegistration": "تسجيل مجاني للأفراد",

  // Provider signup flow
  "auth.providerSignup.steps.accountTitle": "بيانات الحساب",
  "auth.providerSignup.steps.accountSub":
    "الاسم ومعلومات التواصل وكلمة المرور",
  "auth.providerSignup.steps.profileTitle": "الملف الشخصي العام",
  "auth.providerSignup.steps.profileSub": "صورة ونبذة (اختياري)",
  "auth.providerSignup.steps.emailTitle": "تحقق من البريد الإلكتروني",
  "auth.providerSignup.steps.emailSub": "أكّد عنوان بريدك الإلكتروني",
  "auth.providerSignup.subtitle":
    "ثلاث خطوات لإنشاء حساب مزوّد الخدمة.",
  "auth.providerSignup.trustProtection":
    "الدفع محمي حتى تأكيد التسليم",
  "auth.providerSignup.trustReview": "مراجعة يدوية لمستندات التحقق",
  "auth.providerSignup.trustFree": "إنشاء حساب مزوّد خدمة مجانًا",
  "auth.providerSignup.profileTitle": "ملفك الشخصي العام",
  "auth.providerSignup.profileSubtitle":
    "أضف صورة ووصفًا قصيرًا للعملاء. يمكنك أيضًا إضافة هذه التفاصيل لاحقًا من ملفك الشخصي.",
  "auth.providerSignup.profileNote":
    "تُرفع مستندات الهوية والفئة لاحقًا في مركز التوثيق. ستحتاج إلى هوية معتمدة ومؤهل فئة معتمد قبل نشر أي خدمة.",
  "auth.providerSignup.skipProfile":
    "إنشاء الحساب دون تفاصيل الملف الشخصي",
  "auth.providerSignup.submitProfile": "إنشاء الحساب بهذه التفاصيل",
  "auth.providerSignup.aboutLabel": "نبذة",
  "auth.providerSignup.aboutHint": "(اختياري، 10–600 حرف)",
  "auth.providerSignup.aboutMin": "أضف 10 أحرف على الأقل",
  "auth.providerSignup.aboutPlaceholder": "شارك خبرتك ومؤهلاتك…",

  // Sign-in left marketing panel
  "auth.marketing.badge": "كل شيء في مكان واحد",
  "auth.progress.eyebrow": "إنشاء حساب",
  "auth.marketing.verified": "مزوّدون موثّقون · الأسعار باليورو",
  "auth.marketing.titleLine1": "كل ما تحتاجه",
  "auth.marketing.titleLine2": "لتزدهر في ألمانيا",
  "auth.marketing.subtitle":
    "من استشارات التأشيرة إلى دورات اللغة — تربطك Germany Assist بالخدمات المناسبة في الوقت المناسب.",
  "auth.marketing.coursesTitle": "دورات اللغة الألمانية",
  "auth.marketing.coursesDesc":
    "دورات من A1 إلى C2 مع مزوّدين معتمدين بالقرب منك",
  "auth.marketing.coursesTag": "شائع",
  "auth.marketing.visaTitle": "استشارات التأشيرة والإقامة",
  "auth.marketing.visaDesc": "إرشاد متخصص في كل خطوة من طلبك",
  "auth.marketing.jobsTitle": "دعم البحث عن عمل",
  "auth.marketing.jobsDesc":
    "مراجعة السيرة الذاتية والتحضير للمقابلات والتواصل مع أصحاب العمل",
  "auth.marketing.housingTitle": "السكن والاندماج",
  "auth.marketing.housingDesc": "ابحث عن سكن واستقر في مجتمعك الجديد",
  "auth.marketing.docsTitle": "المساعدة في المستندات والتسجيل",
  "auth.marketing.docsDesc":
    "تسجيل العنوان والتأمين الصحي والحسابات المصرفية والمزيد",

  // Quick questions
  "auth.quick.title": "لنجهّز حسابك",
  "auth.quick.subtitle":
    "أجب عن بضعة أسئلة سريعة وسنوجّهك إلى نموذج التسجيل المناسب — لا يستغرق أكثر من 30 ثانية.",
  "auth.quick.goalQuestion": "ما هدفك الرئيسي على Germany Assist؟",
  "auth.quick.goalRelocateTitle": "هدفي هو السفر إلى ألمانيا للعمل أو الدراسة.",
  "auth.quick.goalRelocateDesc":
    "أحتاج إلى خطة واضحة لبدء حياتي في ألمانيا. أبحث عن مساعدة في التأشيرة، والتقديم للجامعات، وترجمة مستنداتي، أو معادلة شهاداتي. أريد إيجاد الوظيفة أو التدريب المناسب وتحسين مهاراتي في اللغة الألمانية للنجاح في مسيرتي الجديدة.",
  "auth.quick.goalServiceTitle":
    "أقدّم خدمات للأشخاص الذين يسعون إلى السفر إلى ألمانيا.",
  "auth.quick.goalServiceDesc":
    "أنا خبير أو شركة أقدّم خبرة في مجالات مثل تعليم اللغات، والترجمة المعتمدة، والإرشاد المهني، واستشارات التأشيرة، أو دعم الانتقال، وأرغب في عرض خدماتي على هذه المنصة.",
  "auth.quick.almost": "أوشكت على الانتهاء!",
  "auth.quick.oneMore": "سؤال أخير لتخصيص حسابك.",
  "auth.quick.typeQuestion": "كيف تقدّم خدماتك؟",
  "auth.quick.freelancerTitle": "مستقل",
  "auth.quick.freelancerDesc":
    "أنا محترف يعمل لحسابه الخاص ويقدّم الخدمات مباشرة للعملاء. وسواء كنت مدرّسًا أو مترجمًا أو مستشارًا، أعتمد على خبرتي الشخصية وشهاداتي لتقديم دعم عالي الجودة.",
  "auth.quick.companyTitle": "شركة أو مدرسة أو مؤسسة",
  "auth.quick.companyDesc":
    "نحن شركة رسمية أو مؤسسة مرخّصة. نعمل كفريق احترافي لديه رخصة تجارية مسجّلة لتقديم خدمات متنوعة على مستوى الشركات أو الوكالات.",
  "auth.quick.match": "تم العثور على المطابقة المثالية",
  "auth.quick.basedOn": "بناءً على إجاباتك، هذا نوع الحساب الذي سننشئه لك:",
  "auth.quick.individualRole": "فرد",
  "auth.quick.individualRoleDesc":
    "إرشاد خطوة بخطوة لطلبات التأشيرة ودورات اللغة ومعادلة الشهادات وكل ما تحتاجه للاستقرار في ألمانيا.",
  "auth.quick.freelancerRole": "مزوّد خدمة — مستقل",
  "auth.quick.freelancerRoleDesc":
    "احصل على شارات موثّقة عند اعتماد مستنداتك، وطوّر عملك المستقل على المنصة.",
  "auth.quick.companyRole": "مزوّد خدمة — شركة",
  "auth.quick.companyRoleDesc":
    "سجّل مؤسستك أو مدرسة اللغات، وادعُ فريقك من صفحة الفريق، وتواصل مع العملاء الذين يبحثون عن مدارس لغات ووكالات.",
  "auth.quick.tagVisa": "مساعدة في التأشيرة",
  "auth.quick.tagLanguage": "دورة لغة",
  "auth.quick.tagRecognition": "معادلة الشهادات",
  "auth.quick.tagRelocation": "الانتقال",
  "auth.quick.tagCareerCoach": "مدرب مهني",
  "auth.quick.tagTranslator": "مترجم",
  "auth.quick.tagConsultant": "مستشار",
  "auth.quick.tagTeacher": "مدرّس",
  "auth.quick.tagLanguageSchool": "مدرسة لغات",
  "auth.quick.tagAgency": "وكالة",
  "auth.quick.tagRecruitment": "توظيف",
  "auth.quick.tagOrganisation": "مؤسسة",
  "auth.quick.confirm": "نعم، أنشئ حسابي",
  "auth.quick.restart": "هذا لا يناسبني، ابدأ من جديد",

  // Role selection
  "auth.role.welcome": "مرحبًا! من أنت؟",
  "auth.role.subtitle":
    "اختر دورك للبدء. ستتمكن من تسجيل الدخول عبر Google أو Apple أو Facebook بعد الاختيار.",
  "auth.role.individualTitle": "فرد",
  "auth.role.individualDesc":
    "الباحثون عن عمل والطلاب والمتقدمون للمنح وكل من يخطط للانتقال إلى ألمانيا. احصل مجانًا على إعلانات وظائف موثّقة ومنح دراسية ودورات لغة وخدمات تأشيرة وإرشاد شامل للانتقال.",
  "auth.role.providerTitle": "مزوّد خدمة",
  "auth.role.providerDesc":
    "مدارس اللغات والمدربون المهنيون والمترجمون ومستشارو التأشيرات وخبراء معادلة الشهادات وأخصائيو الانتقال. احصل على شارات موثّقة عند اعتماد مستنداتك، وتواصل مع العملاء الباحثين عن الدعم في ألمانيا.",
  "auth.role.tagJobSeeker": "باحث عن عمل",
  "auth.role.tagStudent": "طالب",
  "auth.role.tagScholarship": "منحة دراسية",
  "auth.role.tagRelocation": "الانتقال",
  "auth.role.tagChanceCard": "بطاقة الفرص",
  "auth.role.tagLanguageSchool": "مدرسة لغات",
  "auth.role.tagCareerCoach": "مدرب مهني",
  "auth.role.tagTranslator": "مترجم",
  "auth.role.tagVisaConsultant": "مستشار تأشيرات",
  "auth.role.tagRecruiter": "مسؤول توظيف",
  "auth.role.readGuide": "اقرأ الدليل الكامل",
  "auth.role.howWork": "كيف تعمل؟",
  "auth.role.freelancerTitle": "مستقل",
  "auth.role.freelancerDesc":
    "أعمل بشكل مستقل كمحترف فردي — مستشار أو مدرّس أو مدرب.",
  "auth.role.companyTitle": "شركة / مؤسسة",
  "auth.role.companyDesc":
    "أمثّل شركة مسجّلة أو مدرسة لغات أو وكالة أو مؤسسة لديها موظفون.",
  "auth.role.guide.individualTitle": "حساب فردي",
  "auth.role.guide.individualDesc":
    "للباحثين عن عمل والطلاب والمتقدمين للمنح وكل من ينتقل إلى ألمانيا. احصل على وصول كامل ومجاني إلى جميع الفرص على المنصة.",
  "auth.role.guide.benefitFree": "تسجيل مجاني — دون رسوم للانضمام",
  "auth.role.guide.benefitBrowse":
    "تصفّح الوظائف والمنح والبرامج الجامعية الموثّقة",
  "auth.role.guide.benefitEscrow":
    "المدفوعات محمية حتى تأكيد التسليم",
  "auth.role.guide.benefitSteps":
    "إرشاد خطوة بخطوة للانتقال من التقديم حتى الوصول",
  "auth.role.guide.benefitConnect":
    "تواصل مع مزوّدين معتمدين للتأشيرة واللغة ومعادلة الشهادات والمزيد",
  "auth.role.guide.benefitProgress": "تابع تقدمك في لوحة التحكم الشخصية",
  "auth.role.guide.providerTitle": "دليل مزوّد الخدمة",
  "auth.role.guide.providerDesc":
    "لمدارس اللغات والمدربين والمترجمين ومستشاري التأشيرات وأخصائيي الانتقال ومسؤولي التوظيف. تواصل مع العملاء الباحثين عن الدعم في ألمانيا.",
  "auth.role.guide.benefitBadges":
    "احصل على شارات موثّقة: مدرّس معتمد، مترجم محلف، وكالة مرخّصة...",
  "auth.role.guide.benefitMarket":
    "وصول إلى الأسواق في ألمانيا والدول الناطقة بالعربية",
  "auth.role.guide.benefitFee":
    "رسوم منصة 20% فقط عند تحرير الطلب — دون تكاليف مسبقة",
  "auth.role.guide.benefitVisibility":
    "اعرض خدماتك على العملاء الباحثين عن دعم الانتقال",
  "auth.role.guide.benefitClients": "تواصل مباشر عبر المنصة مع العملاء",
  "auth.role.guide.benefitAnalytics":
    "أدر خدماتك وطلباتك ورسائلك من لوحة تحكم واحدة",

  // Guide modal
  "auth.guide.gotIt": "فهمت — لنبدأ!",
  "auth.guide.viewFull": "عرض الدليل الكامل",
  "auth.guide.comingSoon": "سيتوفر الدليل الكامل قريبًا!",

  // Basic info form
  "auth.basic.accountFreelancer": "حساب مستقل",
  "auth.basic.accountCompany": "حساب شركة / مؤسسة",
  "auth.basic.subtitle": "محترف مستقل · التحقق بالشارات",
  "auth.basic.orEmail": "أو أنشئ حسابًا بالبريد الإلكتروني",
  "auth.basic.sectionBasic": "المعلومات الأساسية",
  "auth.basic.firstNamePlaceholder": "أحمد",
  "auth.basic.lastNamePlaceholder": "محمد",
  "auth.basic.nationalityPlaceholder": "اختر جنسيتك",
  "auth.basic.countryPlaceholder": "اختر البلد",
  "auth.basic.nameHint":
    "أدخل اسمك تمامًا كما يظهر في جواز سفرك أو هويتك الرسمية.",
  "auth.basic.emailPlaceholder": "your@email.com",
  "auth.basic.phonePlaceholder": "+20 100 000 0000",
  "auth.basic.companyPlaceholder": "اسم الشركة المسجّل الرسمي",
  "auth.basic.passwordPlaceholder": "أنشئ كلمة مرور",
  "auth.basic.confirmPlaceholder": "أعد إدخال كلمة المرور",
  "auth.basic.checkingEmail": "جارٍ التحقق من البريد الإلكتروني…",

  // Validation messages
  "auth.validation.firstNameRequired": "الاسم الأول مطلوب",
  "auth.validation.firstNameMax": "يجب ألا يزيد الاسم الأول عن 50 حرفًا",
  "auth.validation.firstNameInvalid":
    "يمكن أن يحتوي الاسم الأول على الحروف والمسافات والشرطات والفواصل العليا فقط",
  "auth.validation.lastNameRequired": "اسم العائلة مطلوب",
  "auth.validation.lastNameMax": "يجب ألا يزيد اسم العائلة عن 50 حرفًا",
  "auth.validation.lastNameInvalid":
    "يمكن أن يحتوي اسم العائلة على الحروف والمسافات والشرطات والفواصل العليا فقط",
  "auth.validation.emailRequired": "البريد الإلكتروني مطلوب",
  "auth.validation.emailInvalid": "صيغة البريد الإلكتروني غير صحيحة",
  "auth.validation.phoneRequired": "رقم الهاتف مطلوب",
  "auth.validation.phoneInvalid":
    "أدخل رقم هاتف صالحًا مع رمز الدولة (مثل +49 151 23456789)",
  "auth.validation.passwordRequired": "كلمة المرور مطلوبة",
  "auth.validation.passwordMin": "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل",
  "auth.validation.passwordUpper":
    "يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل",
  "auth.validation.passwordLower":
    "يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل",
  "auth.validation.passwordNumber":
    "يجب أن تحتوي كلمة المرور على رقم واحد على الأقل",
  "auth.validation.passwordSpecial":
    "يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل",
  "auth.validation.confirmRequired": "يرجى تأكيد كلمة المرور",
  "auth.validation.passwordsMismatch": "كلمتا المرور غير متطابقتين",
  "auth.validation.nationalityRequired": "يرجى اختيار جنسيتك",
  "auth.validation.countryRequired": "يرجى اختيار بلد إقامتك",
  "auth.validation.companyRequired": "اسم الشركة مطلوب",
  "auth.validation.companyMax": "يجب ألا يزيد اسم الشركة عن 100 حرف",
  "auth.validation.emailExists": "هذا البريد الإلكتروني مسجّل بالفعل",

  // Additional info
  "auth.additional.stepProfile": "الملف الشخصي",
  "auth.additional.stepCategories": "الفئات",
  "auth.additional.profileTitle": "إعداد الملف الشخصي",
  "auth.additional.profileProviderDesc":
    "أضف صورة ووصفًا ليتمكن العملاء من معرفة المزيد عنك. يمكنك أيضًا إضافة هذه التفاصيل لاحقًا في ملفك الشخصي.",
  "auth.additional.profileIndividualDesc":
    "ارفع صورة للملف الشخصي، وإن أردت هويتك، لتفعيل حسابك.",
  "auth.additional.aboutLabel": "نبذة",
  "auth.additional.aboutHint": "(اختياري، 10–600 حرف)",
  "auth.additional.aboutPlaceholder": "شارك خبرتك ومؤهلاتك…",
  "auth.additional.aboutMin": "أضف 10 أحرف على الأقل",
  "auth.additional.categoryTitle": "فئتك",
  "auth.additional.categoryDesc":
    "اختر الخدمات التي تقدّمها. سنوضّح لك المستندات التي يمكنك رفعها للحصول على شارات موثّقة.",
  "auth.additional.identityTitle": "التحقق من الهوية",
  "auth.additional.identityDesc":
    "تُرفع مستندات التحقق لاحقًا في مركز التوثيق. تُراجع يدويًا ولا تُشارك علنًا أبدًا.",
  "auth.additional.identityDescFreelancer":
    "تُرفع مستندات التحقق لاحقًا في مركز التوثيق. تحتاج حسابات المستقلين أيضًا إلى مؤهل فئة معتمد قبل نشر أي خدمة.",
  "auth.additional.idTitle": "جواز السفر أو الهوية الوطنية",
  "auth.additional.idOptionalDesc":
    "اختياري — ارفع نسخة واضحة أو صورة (PDF أو JPG أو PNG). يساعد ذلك على تسريع التحقق ولا تتم مشاركته علنًا أبدًا.",
  "auth.additional.idRequiredDesc":
    "ارفع نسخة ممسوحة أو صورة واضحة — PDF أو JPG أو PNG.",
  "auth.additional.proofTitle": "إثبات الإقامة",
  "auth.additional.proofDesc":
    "اختياري — فاتورة مرافق أو مستند رسمي خلال آخر 3 أشهر (PDF أو JPG أو PNG).",
  "auth.additional.businessTitle": "تسجيل النشاط التجاري",
  "auth.additional.businessDescCompany":
    "ارفع Gewerbeanmeldung أو مستند تسجيل معادلًا مع هويتك في مركز التوثيق.",
  "auth.additional.submit": "إرسال ومتابعة",
  "auth.additional.next": "الخطوة التالية",

  // Email verification status list
  "auth.verify.accountCreated": "تم إنشاء الحساب بنجاح",
  "auth.verify.emailPending": "التحقق من البريد الإلكتروني قيد الانتظار",
  "auth.verify.escrowReady": "التالي: سجّل الدخول لإكمال الإعداد",

  // Profile image upload
  "auth.profile.label": "صورة الملف الشخصي",
  "auth.profile.optional": "اختياري، مربعة 1:1",
  "auth.profile.previewAlt": "معاينة صورة الملف الشخصي",
  "auth.profile.imageFailed": "تعذّر تحميل الصورة",
  "auth.profile.change": "تغيير",
  "auth.profile.current": "الصورة الحالية",
  "auth.profile.remove": "إزالة صورة الملف الشخصي",
  "auth.profile.upload": "انقر لرفع صورتك",
  "auth.profile.specs":
    "JPG أو PNG — مربعة (1:1) — بحد أدنى 400×400 بكسل — بحد أقصى 5 ميغابايت",
  "auth.profile.tooLarge": "يجب أن يكون حجم الصورة أقل من 5 ميغابايت.",

  // File upload
  "auth.file.tooLarge": "يجب أن يكون حجم الملف أقل من 2 ميغابايت.",
  "auth.file.maxFiles": "يُسمح بحد أقصى {count} ملفات.",
  "auth.file.upload": "رفع",
  "auth.file.addMore": "إضافة المزيد من الملفات",
  "auth.file.removeFile": "إزالة الملف",
  "auth.file.removeNamed": "إزالة {name}",
  "auth.file.unnamed": "ملف",

  // Category select
  "auth.category.mainLabel": "الفئة الرئيسية",
  "auth.category.chooseOne": "(اختر واحدة)",
  "auth.category.placeholder": "اختر الفئة…",
  "auth.category.credentialsTitle": "المستندات المطلوب رفعها",
  "auth.category.credentialsMeta":
    "احصل على شارات موثّقة · PDF أو JPG أو PNG · بحد أقصى 2 ميغابايت",
  "auth.category.uploadInfo":
    "ارفع مستنداتك للحصول على شارات في ملفك العام. كلما زاد ما تتحقق منه، ارتفع ترتيبك في نتائج البحث.",
  "auth.category.filesUploaded": "الملفات المرفوعة: {count}",
  "auth.category.accepted": "المستندات والملفات المقبولة",
  "auth.category.clickUpload": "انقر لرفع الملفات",
  "auth.category.fileSpecs": "PDF أو JPG أو PNG · بحد أقصى 2 ميغابايت لكل ملف",
  "auth.category.emptyHint":
    "اختر فئة أعلاه لمعرفة المستندات التي يمكنك رفعها.",
  "auth.category.maxFilesPerCategory": "يُسمح بحد أقصى {count} ملفات لكل فئة",

  // Password input strength chips
  "auth.password.chars": "8+ أحرف",
  "auth.password.upper": "حرف كبير",
  "auth.password.lower": "حرف صغير",
  "auth.password.number": "رقم",
  "auth.password.special": "رمز خاص",

  // Sign-in validation and extras
  "auth.signin.emailRequired": "يرجى إدخال بريدك الإلكتروني.",
  "auth.signin.emailInvalid": "يرجى إدخال بريد إلكتروني صالح.",
  "auth.signin.passwordRequired": "يرجى إدخال كلمة المرور.",
  "auth.signin.passwordPlaceholder": "أدخل كلمة المرور",
  "auth.2fa.invalid": "لم يتم قبول هذا الرمز. يرجى المحاولة مرة أخرى.",
  "auth.signup.google": "إنشاء حساب عبر Google",
  "auth.google.failed": "فشل التحقق عبر Google",

  // Forgot password extras
  "auth.forgot.emailInvalid": "يرجى إدخال بريد إلكتروني صالح.",
  "auth.forgot.sendFailed":
    "تعذّر إرسال رمز إعادة التعيين. يرجى المحاولة مرة أخرى.",
  "auth.forgot.invalidCode":
    "الرمز غير صالح. يرجى التحقق منه والمحاولة مرة أخرى.",
  "auth.forgot.resendFailed":
    "تعذّر إعادة إرسال الرمز. يرجى المحاولة مرة أخرى.",
  "auth.forgot.reqLength": "8 أحرف على الأقل",
  "auth.forgot.reqUpper": "يحتوي على حرف كبير",
  "auth.forgot.reqLower": "يحتوي على حرف صغير",
  "auth.forgot.reqNumber": "يحتوي على رقم",
  "auth.forgot.reqSpecial": "يحتوي على رمز خاص",
  "auth.forgot.passwordRequired": "يرجى إدخال كلمة مرور جديدة.",
  "auth.forgot.passwordWeak": "كلمة المرور لا تستوفي المتطلبات.",
  "auth.forgot.passwordMismatch": "كلمتا المرور غير متطابقتين.",
  "auth.forgot.resetFailed":
    "تعذّرت إعادة تعيين كلمة المرور. يرجى المحاولة مرة أخرى.",
  "auth.forgot.strengthVeryWeak": "ضعيفة جدًا",
  "auth.forgot.strengthWeak": "ضعيفة",
  "auth.forgot.strengthFair": "متوسطة",
  "auth.forgot.strengthStrong": "قوية",
  "auth.forgot.strengthVeryStrong": "قوية جدًا",
  "auth.forgot.stepOf": "الخطوة {step} من {total}",
  "auth.forgot.stepEmail": "البريد الإلكتروني",
  "auth.forgot.stepVerify": "التحقق",
  "auth.forgot.stepNewPassword": "كلمة مرور جديدة",
  "auth.forgot.passwordPlaceholder": "8 أحرف على الأقل",
  "auth.forgot.confirmPlaceholder": "أعد إدخال كلمة المرور",
  "auth.forgot.matchOk": "كلمتا المرور متطابقتان",
  "auth.forgot.matchFail": "كلمتا المرور غير متطابقتين",

  // Terms consent
  "auth.terms.agreePrefix": "أوافق على",
  "auth.terms.termsLabel": "شروط الخدمة",
  "auth.terms.andConnector": "و",
  "auth.terms.privacyLabel": "سياسة الخصوصية",
  "auth.terms.suffix":
    "، بما في ذلك سياسة التواصل عبر المنصة فقط وقواعد حماية الدفع.",
  "auth.signup.termsRequired": "يجب أن توافق على شروط الخدمة وسياسة الخصوصية",
  "auth.signup.completePreviousStep": "يرجى إكمال الخطوة السابقة أولًا.",
  "auth.signup.completeBasicInfo": "يرجى إكمال المعلومات الأساسية أولًا.",

  // Skip page
  "auth.skip.title": "أوشكت على الانتهاء!",
  "auth.skip.subtitle":
    "حسابك الأساسي جاهز. هل تريد إضافة الموقع والمستندات الآن؟",
  "auth.skip.addDetailsBody":
    "تساعد إضافة موقعك ومستنداتك على التحقق من حسابك بشكل أسرع وتفتح جميع الميزات. لا يستغرق الأمر سوى دقيقتين.",
  "auth.skip.processing": "جارٍ معالجة طلبك...",
  "auth.skip.processingShort": "جارٍ المعالجة...",
};

export default messages;
