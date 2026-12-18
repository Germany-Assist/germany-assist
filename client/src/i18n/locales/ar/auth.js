const messages = {
  // Shared header and inputs
  "auth.header.homeLabel": "Germany Assist — الصفحة الرئيسية",
  "auth.emailPlaceholder": "you@example.com",

  // Sign-in header
  "auth.signinHeader.newHere": "أول مرة هنا؟",
  "auth.signinHeader.createAccount": "إنشاء حساب",

  // Sign-up header
  "auth.signupHeader.alreadyHave": "لديك حساب بالفعل؟",
  "auth.signupHeader.signIn": "دخول",

  // Sign-up progress shell
  "auth.progress.label": "تقدّم إنشاء الحساب",
  "auth.progress.open": "فتح قائمة تقدّم إنشاء الحساب",
  "auth.progress.close": "إغلاق قائمة تقدّم إنشاء الحساب",
  "auth.progress.stepOf": "الخطوة {current} من {total}",
  "auth.progress.mobileLabel": "الخطوة {current} من {total}: {label}",
  "auth.progress.eyebrow": "إنشاء حساب",

  // Sign-in left marketing panel
  "auth.marketing.badge": "كل شيء في مكان واحد",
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

  // Role chooser
  "auth.chooser.title": "كيف ستستخدم Germany Assist؟",
  "auth.chooser.subtitle":
    "اختر الحساب الذي يناسبك. لا يستغرق إنشاؤه أكثر من دقيقة.",
  "auth.chooser.clientDesc":
    "أنتقل إلى ألمانيا للعمل أو الدراسة أو لأسباب عائلية.",
  "auth.chooser.freelancerDesc": "أقدّم الخدمات بشكل مستقل كمحترف.",
  "auth.chooser.companyDesc":
    "نقدّم الخدمات كشركة مسجّلة أو مدرسة أو وكالة.",
  "auth.chooser.orChooseRole": "أو اختر دورًا",

  // Roles and role context
  "auth.roles.client": "عميل",
  "auth.roles.freelancer": "مستقل",
  "auth.roles.company": "شركة أو مؤسسة",
  "auth.roles.clientSubtitle":
    "اعثر على مختصين موثّقين وخطّط لانتقالك إلى ألمانيا.",
  "auth.roles.freelancerSubtitle":
    "اعرض خدماتك وأدرها من لوحة التحكم.",
  "auth.roles.companySubtitle":
    "أنشئ حساب مؤسستك. لنشر الخدمات، ستتحقق من هويتك وترفع سجل النشاط التجاري (Gewerbeanmeldung أو ما يعادله).",
  "auth.roles.signingUpAs": "التسجيل باسم {role}",
  "auth.roles.changeRole": "تغيير الدور",

  // Sign-up sidebar
  "auth.sidebar.chooserTitle": "اختر دورك",
  "auth.sidebar.chooserSubtitle":
    "اختر كيف ستستخدم Germany Assist. يمكنك إنشاء حسابك في نحو دقيقة.",
  "auth.sidebar.stepsIntro": "ثلاث خطوات لإنشاء حسابك.",
  "auth.sidebar.steps.account": "بيانات الحساب",
  "auth.sidebar.steps.accountSub": "الاسم والبريد الإلكتروني وكلمة المرور",
  "auth.sidebar.steps.verify": "تحقق من البريد الإلكتروني",
  "auth.sidebar.steps.verifySub": "أكّد عنوان بريدك الإلكتروني",
  "auth.sidebar.steps.finish": "أكمل ملفك الشخصي",
  "auth.sidebar.steps.finishSubDefault": "أكمل ملفك من لوحة التحكم",
  "auth.sidebar.steps.finishSubClient": "تابع إلى خطوات انتقالك",
  "auth.sidebar.steps.finishSubFreelancer": "أعدّ ملفك كمزوّد خدمة",
  "auth.sidebar.steps.finishSubCompany":
    "أضف مستندات التحقق للنشر",

  // Role-specific trust items
  "auth.trust.paymentProtected": "الدفع محمي حتى تأكيد التسليم",
  "auth.trust.reviewedCredentials": "مراجعة لمؤهلات المختصين",
  "auth.trust.freeToJoin": "الانضمام مجاني",
  "auth.trust.manualReview": "مراجعة يدوية للمؤهلات",
  "auth.trust.platformFee": "رسوم منصة 20% عند تحرير الطلب",
  "auth.trust.manageServices": "إدارة الخدمات من لوحة التحكم",
  "auth.trust.teamInvites": "حسابات فريق مع دعوات للموظفين",
  "auth.trust.businessRegistration":
    "سجل النشاط التجاري مطلوب للنشر",

  // Account step
  "auth.basic.headingClient": "أنشئ حسابك كعميل",
  "auth.basic.headingFreelancer": "أنشئ حسابك كمستقل",
  "auth.basic.headingCompany": "أنشئ حساب شركتك",
  "auth.basic.backToRole": "العودة إلى اختيار الدور",
  "auth.basic.orEmail": "أو أدخل بياناتك بالبريد الإلكتروني",
  "auth.basic.sectionAbout": "عنك",
  "auth.basic.sectionAccount": "أمان الحساب",
  "auth.basic.firstNamePlaceholder": "أحمد",
  "auth.basic.lastNamePlaceholder": "محمد",
  "auth.basic.nationalityPlaceholder": "اختر جنسيتك",
  "auth.basic.countryPlaceholder": "اختر البلد",
  "auth.basic.nameHint":
    "أدخل اسمك تمامًا كما يظهر في جواز سفرك أو هويتك الرسمية.",
  "auth.basic.emailPlaceholder": "your@email.com",
  "auth.basic.phonePlaceholder": "+49 151 23456789",
  "auth.basic.companyLabel": "اسم الشركة المسجّل",
  "auth.basic.companyPlaceholder": "مثال: Beispiel GmbH",
  "auth.basic.whyWeAsk":
    "نطلب هذه البيانات لإكمال ملف الانتقال الخاص بك. يمكنك التواصل مع الدعم لتحديثها لاحقًا.",
  "auth.basic.googleHelper":
    "سيتم إنشاء حسابك عبر Google، لذا لن تحتاج إلى كلمة مرور أو تأكيد البريد الإلكتروني.",
  "auth.basic.googleNoPassword":
    "ستسجّل الدخول عبر Google. لا حاجة إلى كلمة مرور.",
  "auth.basic.passwordPlaceholder": "أنشئ كلمة مرور",
  "auth.basic.passwordHint":
    "8 أحرف على الأقل، مع حرف كبير وحرف صغير ورقم ورمز خاص.",
  "auth.basic.checkingEmail": "جارٍ التحقق من البريد الإلكتروني…",
  "auth.basic.submit": "إنشاء حسابي",
  "auth.basic.submitting": "جارٍ إنشاء الحساب…",

  // Validation messages
  "auth.validation.firstNameRequired": "الاسم الأول مطلوب",
  "auth.validation.firstNameMax": "يجب ألا يزيد الاسم الأول عن 50 حرفًا",
  "auth.validation.firstNameInvalid":
    "يمكن أن يحتوي الاسم الأول على الحروف والمسافات والشرطات والفواصل العليا والنقاط فقط",
  "auth.validation.lastNameRequired": "اسم العائلة مطلوب",
  "auth.validation.lastNameMax": "يجب ألا يزيد اسم العائلة عن 50 حرفًا",
  "auth.validation.lastNameInvalid":
    "يمكن أن يحتوي اسم العائلة على الحروف والمسافات والشرطات والفواصل العليا والنقاط فقط",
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
  "auth.validation.nationalityRequired": "يرجى اختيار جنسيتك",
  "auth.validation.countryRequired": "يرجى اختيار بلد إقامتك",
  "auth.validation.companyRequired": "اسم الشركة مطلوب",
  "auth.validation.companyMax": "يجب ألا يزيد اسم الشركة عن 100 حرف",
  "auth.validation.emailExists": "هذا البريد الإلكتروني مسجّل بالفعل",

  // Email verification status list
  "auth.verify.accountCreated": "تم إنشاء الحساب",
  "auth.verify.emailPending": "التحقق من البريد الإلكتروني قيد الانتظار",
  "auth.verify.finishProfile": "أكمل ملفك الشخصي",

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
  "auth.signup.google": "المتابعة عبر Google",
  "auth.signup.googleHelper":
    "ينشئ حسابك عبر Google، لذا لن تحتاج إلى كلمة مرور أو تأكيد البريد الإلكتروني.",
  "auth.google.pendingTitle": "المتابعة عبر Google",
  "auth.google.pendingBody":
    "اختر أدناه كيف ستستخدم Germany Assist لإكمال إنشاء حسابك.",
  "auth.google.changeAccount": "تغيير حساب Google",
  "auth.google.accountSecured": "تم ربط حساب Google",
  "auth.google.emailLocked": "البريد الإلكتروني من حساب Google",
  "auth.google.useEmailInstead":
    "استخدام البريد الإلكتروني وكلمة المرور بدلًا من ذلك",
  "auth.google.unavailable":
    "تسجيل الدخول عبر Google غير متاح الآن. أدخل بياناتك يدويًا.",
  "auth.google.failed": "فشل التحقق عبر Google",

  // Forgot password extras
  "auth.forgot.codeLabel": "رمز التحقق",
  "auth.forgot.didntReceive": "لم يصلك؟",
  "auth.forgot.resend": "إعادة إرسال الرمز",
  "auth.forgot.emailInvalid": "يرجى إدخال بريد إلكتروني صالح.",
  "auth.forgot.sendFailed":
    "تعذّر إرسال رمز إعادة التعيين. يرجى المحاولة مرة أخرى.",
  "auth.forgot.invalidCode":
    "الرمز غير صالح. يرجى التحقق منه والمحاولة مرة أخرى.",
  "auth.forgot.invalidLink":
    "رابط إعادة التعيين غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا.",
  "auth.forgot.verifyingLinkTitle": "جارٍ التحقق من رابط إعادة التعيين",
  "auth.forgot.verifyingLinkBody":
    "يرجى الانتظار بينما نؤكد رابطك ونفتح خطوة كلمة المرور.",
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

  // الإعداد الأول لكلمة المرور للحسابات التي لا تحتوي على كلمة مرور
  "auth.passwordSetup.title": "إعداد كلمة مرور",
  "auth.passwordSetup.intro":
    "لا يحتوي هذا الحساب على كلمة مرور بعد. أعد كلمة مرور لتتمكن أيضًا من تسجيل الدخول ببريدك الإلكتروني وكلمة مرور. سنرسل رمزًا لمرة واحدة إلى {email}.",
  "auth.passwordSetup.codeHint":
    "الرمز صالح لمدة 10 دقائق ويمكن استخدامه مرة واحدة. عند طلب رمز جديد تصبح جميع الرموز السابقة غير صالحة.",
  "auth.passwordSetup.sendCode": "إرسال الرمز",
  "auth.passwordSetup.sendingCode": "جارٍ إرسال الرمز…",
  "auth.passwordSetup.resendCode": "إرسال رمز جديد",
  "auth.passwordSetup.codeSent":
    "تم إرسال رمز مكوّن من 6 أرقام إلى {email}. وهو صالح لمدة 10 دقائق.",
  "auth.passwordSetup.codeSendError":
    "تعذّر إرسال الرمز. يرجى المحاولة مرة أخرى.",
  "auth.passwordSetup.codeLabel": "رمز البريد الإلكتروني",
  "auth.passwordSetup.codeRequired":
    "أدخل الرمز المكوّن من 6 أرقام الوارد في البريد الإلكتروني.",
  "auth.passwordSetup.codeInvalid":
    "هذا الرمز غير صالح أو تم استخدامه مسبقًا. اطلب رمزًا جديدًا وحاول مرة أخرى.",
  "auth.passwordSetup.codeExpired":
    "انتهت صلاحية هذا الرمز. اطلب رمزًا جديدًا وحاول مرة أخرى.",
  "auth.passwordSetup.totpLabel": "رمز تطبيق المصادقة أو رمز الاسترداد",
  "auth.passwordSetup.totpHint":
    "أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة أو رمز استرداد.",
  "auth.passwordSetup.totpRequired":
    "أدخل رمز تطبيق المصادقة أو رمز الاسترداد للمتابعة.",
  "auth.passwordSetup.totpInvalid":
    "لم يتم قبول رمز تطبيق المصادقة أو رمز الاسترداد هذا. يرجى المحاولة مرة أخرى.",
  "auth.passwordSetup.alreadySet":
    "تم تعيين كلمة مرور لهذا الحساب بالفعل. استخدم نموذج تغيير كلمة المرور بدلًا من ذلك.",
  "auth.passwordSetup.required":
    "لا يحتوي هذا الحساب على كلمة مرور بعد. أعد واحدة باستخدام نموذج رمز البريد الإلكتروني.",
  "auth.passwordSetup.submit": "تعيين كلمة المرور",
  "auth.passwordSetup.saving": "جارٍ تعيين كلمة المرور…",
  "auth.passwordSetup.success":
    "تم تعيين كلمة المرور. يمكنك الآن تسجيل الدخول ببريدك الإلكتروني وكلمة المرور هذه.",
  "auth.passwordSetup.error":
    "تعذّر تعيين كلمة المرور. يرجى المحاولة مرة أخرى.",

  // Terms consent
  "auth.terms.agreePrefix": "أوافق على",
  "auth.terms.termsLabel": "شروط الخدمة",
  "auth.terms.andConnector": "و",
  "auth.terms.privacyLabel": "سياسة الخصوصية",
  "auth.signup.termsRequired":
    "يجب أن توافق على شروط الخدمة وسياسة الخصوصية.",
  "auth.terms.ageConfirm": "أقرّ بأن عمري 18 عامًا على الأقل.",
  "auth.signup.ageRequired": "يجب أن تؤكد أن عمرك 18 عامًا على الأقل.",
};

export default messages;
