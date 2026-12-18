const messages = {
  // Shared header and inputs
  "auth.header.homeLabel": "Germany Assist home",
  "auth.emailPlaceholder": "you@example.com",

  // Sign-in header
  "auth.signinHeader.newHere": "New here?",
  "auth.signinHeader.createAccount": "Create account",

  // Sign-up header
  "auth.signupHeader.alreadyHave": "Already have an account?",
  "auth.signupHeader.signIn": "Sign in",

  // Sign-up progress shell
  "auth.progress.label": "Signup progress",
  "auth.progress.open": "Open signup progress menu",
  "auth.progress.close": "Close signup progress menu",
  "auth.progress.stepOf": "Step {current} of {total}",
  "auth.progress.mobileLabel": "Step {current} of {total}: {label}",
  "auth.progress.eyebrow": "Sign up",

  // Sign-in left marketing panel
  "auth.marketing.badge": "Everything in one place",
  "auth.marketing.verified": "Verified providers · Prices in EUR",
  "auth.marketing.titleLine1": "Everything you need",
  "auth.marketing.titleLine2": "to thrive in Germany",
  "auth.marketing.subtitle":
    "From visa consulting to language courses — Germany Assist connects you with the right services at the right time.",
  "auth.marketing.coursesTitle": "German Language Courses",
  "auth.marketing.coursesDesc":
    "A1 to C2 classes with certified providers near you",
  "auth.marketing.coursesTag": "Popular",
  "auth.marketing.visaTitle": "Visa & Residency Consulting",
  "auth.marketing.visaDesc":
    "Expert guidance through every step of your application",
  "auth.marketing.jobsTitle": "Job Search Support",
  "auth.marketing.jobsDesc":
    "CV reviews, interview prep, and employer connections",
  "auth.marketing.housingTitle": "Housing & Integration",
  "auth.marketing.housingDesc":
    "Find accommodation and settle into your new community",
  "auth.marketing.docsTitle": "Document & Registration Help",
  "auth.marketing.docsDesc":
    "Anmeldung, health insurance, bank accounts and more",

  // Role chooser
  "auth.chooser.title": "How will you use Germany Assist?",
  "auth.chooser.subtitle":
    "Choose the account that fits you. Creating it takes about a minute.",
  "auth.chooser.clientDesc":
    "I'm moving to Germany for work, study or family.",
  "auth.chooser.freelancerDesc":
    "I offer services on my own as a professional.",
  "auth.chooser.companyDesc":
    "We offer services as a registered business, school or agency.",
  "auth.chooser.orChooseRole": "or choose a role",

  // Roles and role context
  "auth.roles.client": "Client",
  "auth.roles.freelancer": "Freelancer",
  "auth.roles.company": "Company or organisation",
  "auth.roles.clientSubtitle":
    "Find verified specialists and plan your move to Germany.",
  "auth.roles.freelancerSubtitle":
    "Offer your services and manage them from your dashboard.",
  "auth.roles.companySubtitle":
    "Set up your organisation's account. To publish services, you'll verify your identity and upload your business registration (Gewerbeanmeldung or equivalent).",
  "auth.roles.signingUpAs": "Signing up as {role}",
  "auth.roles.changeRole": "Change role",

  // Sign-up sidebar
  "auth.sidebar.chooserTitle": "Choose your role",
  "auth.sidebar.chooserSubtitle":
    "Pick how you'll use Germany Assist. You can create your account in about a minute.",
  "auth.sidebar.stepsIntro": "Three steps to create your account.",
  "auth.sidebar.steps.account": "Account details",
  "auth.sidebar.steps.accountSub": "Name, email & password",
  "auth.sidebar.steps.verify": "Verify email",
  "auth.sidebar.steps.verifySub": "Confirm your email address",
  "auth.sidebar.steps.finish": "Finish profile",
  "auth.sidebar.steps.finishSubDefault":
    "Set up your profile from your dashboard",
  "auth.sidebar.steps.finishSubClient": "Continue to your relocation steps",
  "auth.sidebar.steps.finishSubFreelancer":
    "Set up your provider profile",
  "auth.sidebar.steps.finishSubCompany":
    "Add verification documents to publish",

  // Role-specific trust items
  "auth.trust.paymentProtected":
    "Payment is protected until delivery is confirmed",
  "auth.trust.reviewedCredentials": "Reviewed specialist credentials",
  "auth.trust.freeToJoin": "Free to join",
  "auth.trust.manualReview": "Manual review of credentials",
  "auth.trust.platformFee": "20% platform fee when an order is released",
  "auth.trust.manageServices": "Manage services from your dashboard",
  "auth.trust.teamInvites": "Team accounts with staff invites",
  "auth.trust.businessRegistration":
    "Business registration required to publish",

  // Account step
  "auth.basic.headingClient": "Create your client account",
  "auth.basic.headingFreelancer": "Create your freelancer account",
  "auth.basic.headingCompany": "Create your company account",
  "auth.basic.backToRole": "Back to role selection",
  "auth.basic.orEmail": "or enter your details with email",
  "auth.basic.sectionAbout": "About you",
  "auth.basic.sectionAccount": "Account security",
  "auth.basic.firstNamePlaceholder": "Ahmed",
  "auth.basic.lastNamePlaceholder": "Mohamed",
  "auth.basic.nationalityPlaceholder": "Select your nationality",
  "auth.basic.countryPlaceholder": "Select country",
  "auth.basic.nameHint":
    "Enter your name exactly as it appears on your passport or official ID.",
  "auth.basic.emailPlaceholder": "your@email.com",
  "auth.basic.phonePlaceholder": "+49 151 23456789",
  "auth.basic.companyLabel": "Registered company name",
  "auth.basic.companyPlaceholder": "e.g. Example GmbH",
  "auth.basic.whyWeAsk":
    "We ask for these details to complete your relocation profile. You can contact support to update them later.",
  "auth.basic.googleHelper":
    "You'll create this account with Google, so no password or email verification is needed.",
  "auth.basic.googleNoPassword":
    "You'll sign in with Google. No password is needed.",
  "auth.basic.passwordPlaceholder": "Create a password",
  "auth.basic.passwordHint":
    "At least 8 characters, with uppercase, lowercase, a number and a symbol.",
  "auth.basic.checkingEmail": "Checking email…",
  "auth.basic.submit": "Create my account",
  "auth.basic.submitting": "Creating account…",

  // Validation messages
  "auth.validation.firstNameRequired": "First name is required",
  "auth.validation.firstNameMax": "First name must be 50 characters or fewer",
  "auth.validation.firstNameInvalid":
    "First name can only contain letters, spaces, hyphens, apostrophes and periods",
  "auth.validation.lastNameRequired": "Last name is required",
  "auth.validation.lastNameMax": "Last name must be 50 characters or fewer",
  "auth.validation.lastNameInvalid":
    "Last name can only contain letters, spaces, hyphens, apostrophes and periods",
  "auth.validation.emailRequired": "Email is required",
  "auth.validation.emailInvalid": "Invalid email format",
  "auth.validation.phoneRequired": "Phone number is required",
  "auth.validation.phoneInvalid":
    "Enter a valid phone number including your country code (e.g. +49 151 23456789)",
  "auth.validation.passwordRequired": "Password is required",
  "auth.validation.passwordMin": "Password must be at least 8 characters long",
  "auth.validation.passwordUpper":
    "Password must contain at least one uppercase letter",
  "auth.validation.passwordLower":
    "Password must contain at least one lowercase letter",
  "auth.validation.passwordNumber": "Password must contain at least one number",
  "auth.validation.passwordSpecial":
    "Password must contain at least one special character",
  "auth.validation.nationalityRequired": "Please select your nationality",
  "auth.validation.countryRequired": "Please select your country of residence",
  "auth.validation.companyRequired": "Company name is required",
  "auth.validation.companyMax": "Company name must be 100 characters or fewer",
  "auth.validation.emailExists": "This email is already registered",

  // Email verification status list
  "auth.verify.accountCreated": "Account created",
  "auth.verify.emailPending": "Email verification pending",
  "auth.verify.finishProfile": "Finish your profile",

  // Password input strength chips
  "auth.password.chars": "8+ chars",
  "auth.password.upper": "Uppercase",
  "auth.password.lower": "Lowercase",
  "auth.password.number": "Number",
  "auth.password.special": "Special",

  // Sign-in validation and extras
  "auth.signin.emailRequired": "Please enter your email address.",
  "auth.signin.emailInvalid": "Please enter a valid email address.",
  "auth.signin.passwordRequired": "Please enter your password.",
  "auth.signin.passwordPlaceholder": "Enter your password",
  "auth.2fa.invalid": "That code wasn't accepted. Please try again.",
  "auth.signup.google": "Continue with Google",
  "auth.signup.googleHelper":
    "Creates your account with Google, so you won't need a password or email verification.",
  "auth.google.pendingTitle": "Continuing with Google",
  "auth.google.pendingBody":
    "Choose how you'll use Germany Assist below to finish creating your account.",
  "auth.google.changeAccount": "Change Google account",
  "auth.google.accountSecured": "Google account connected",
  "auth.google.emailLocked": "Email from your Google account",
  "auth.google.useEmailInstead": "Use email and password instead",
  "auth.google.unavailable":
    "Google sign-in is unavailable right now. Enter your details manually.",
  "auth.google.failed": "Google authentication failed",

  // Forgot password extras
  "auth.forgot.codeLabel": "Verification code",
  "auth.forgot.didntReceive": "Didn't receive it?",
  "auth.forgot.resend": "Resend code",
  "auth.forgot.emailInvalid": "Please enter a valid email address.",
  "auth.forgot.sendFailed": "Failed to send reset code. Please try again.",
  "auth.forgot.invalidCode": "Invalid code. Please check and try again.",
  "auth.forgot.invalidLink":
    "This reset link is invalid or has expired. Request a new one.",
  "auth.forgot.verifyingLinkTitle": "Verifying your reset link",
  "auth.forgot.verifyingLinkBody":
    "Please wait while we confirm your link and open the password step.",
  "auth.forgot.resendFailed": "Failed to resend code. Please try again.",
  "auth.forgot.reqLength": "At least 8 characters",
  "auth.forgot.reqUpper": "Contains uppercase letter",
  "auth.forgot.reqLower": "Contains lowercase letter",
  "auth.forgot.reqNumber": "Contains a number",
  "auth.forgot.reqSpecial": "Contains a special character",
  "auth.forgot.passwordRequired": "Please enter a new password.",
  "auth.forgot.passwordWeak": "Password does not meet the requirements.",
  "auth.forgot.passwordMismatch": "Passwords do not match.",
  "auth.forgot.resetFailed": "Failed to reset password. Please try again.",
  "auth.forgot.strengthVeryWeak": "Very weak",
  "auth.forgot.strengthWeak": "Weak",
  "auth.forgot.strengthFair": "Fair",
  "auth.forgot.strengthStrong": "Strong",
  "auth.forgot.strengthVeryStrong": "Very strong",
  "auth.forgot.stepOf": "Step {step} of {total}",
  "auth.forgot.stepEmail": "Email",
  "auth.forgot.stepVerify": "Verify",
  "auth.forgot.stepNewPassword": "New password",
  "auth.forgot.passwordPlaceholder": "At least 8 characters",
  "auth.forgot.confirmPlaceholder": "Repeat your password",
  "auth.forgot.matchOk": "Passwords match",
  "auth.forgot.matchFail": "Passwords do not match",

  // First-time password setup for accounts that have no password yet
  "auth.passwordSetup.title": "Set up a password",
  "auth.passwordSetup.intro":
    "This account has no password yet. Set one to also sign in with your email and a password. We will send a one-time code to {email}.",
  "auth.passwordSetup.codeHint":
    "The code is valid for 10 minutes and can be used once. Requesting a new code invalidates all earlier codes.",
  "auth.passwordSetup.sendCode": "Send code",
  "auth.passwordSetup.sendingCode": "Sending code…",
  "auth.passwordSetup.resendCode": "Send a new code",
  "auth.passwordSetup.codeSent":
    "A 6-digit code was sent to {email}. It is valid for 10 minutes.",
  "auth.passwordSetup.codeSendError":
    "Could not send the code. Please try again.",
  "auth.passwordSetup.codeLabel": "Email code",
  "auth.passwordSetup.codeRequired": "Enter the 6-digit code from the email.",
  "auth.passwordSetup.codeInvalid":
    "This code is invalid or was already used. Request a new code and try again.",
  "auth.passwordSetup.codeExpired":
    "This code has expired. Request a new code and try again.",
  "auth.passwordSetup.totpLabel": "Authenticator or recovery code",
  "auth.passwordSetup.totpHint":
    "Enter the 6-digit code from your authenticator app or a recovery code.",
  "auth.passwordSetup.totpRequired":
    "Enter your authenticator or recovery code to continue.",
  "auth.passwordSetup.totpInvalid":
    "This authenticator or recovery code was not accepted. Please try again.",
  "auth.passwordSetup.alreadySet":
    "A password is already set for this account. Use the change password form instead.",
  "auth.passwordSetup.required":
    "This account has no password yet. Set one up with the email code form.",
  "auth.passwordSetup.submit": "Set password",
  "auth.passwordSetup.saving": "Setting password…",
  "auth.passwordSetup.success":
    "Password set. You can now sign in with your email and this password.",
  "auth.passwordSetup.error": "Could not set your password. Please try again.",

  // Terms consent
  "auth.terms.agreePrefix": "I agree to the",
  "auth.terms.termsLabel": "Terms of Service",
  "auth.terms.andConnector": "and the",
  "auth.terms.privacyLabel": "Privacy Policy",
  "auth.signup.termsRequired":
    "You must agree to the Terms of Service and the Privacy Policy.",
  "auth.terms.ageConfirm": "I confirm that I am at least 18 years old.",
  "auth.signup.ageRequired": "You must confirm that you are 18 or older.",
};

export default messages;
