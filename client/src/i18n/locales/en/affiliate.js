const messages = {
  // Role label
  "affiliate.role.affiliate": "Affiliate",

  // Portal shell / nav
  "affiliate.portal.navAria": "Affiliate portal navigation",
  "affiliate.nav.overview": "Overview",
  "affiliate.nav.referrals": "Referrals",
  "affiliate.nav.commissions": "Commissions",
  "affiliate.nav.payouts": "Payouts",
  "affiliate.nav.guide": "Guide",

  // Referral landing (/r/:code)
  "affiliate.referral.checking": "Checking your referral link…",
  "affiliate.referral.invalidTitle": "This referral link is not valid",
  "affiliate.referral.invalidBody":
    "The link may have expired or been deactivated. You can still browse the service catalogue or sign in to your account.",
  "affiliate.referral.browseServices": "Browse services",
  "affiliate.referral.signIn": "Sign in",

  // Invite-only affiliate signup (/affiliate-signup/:code)
  "affiliate.signup.checking": "Checking your invitation…",
  "affiliate.signup.invalidTitle": "This invitation is not available",
  "affiliate.signup.invalidBody":
    "The invite link is invalid, has already been used, or was revoked. Affiliate accounts are invite-only — contact the Germany Assist team if you believe this is a mistake.",
  "affiliate.signup.eyebrow": "Affiliate invitation",
  "affiliate.signup.title": "Create your affiliate account",
  "affiliate.signup.subtitle":
    "You were invited to the Germany Assist affiliate program. Earn {rate}% of every completed order from clients who sign up through your personal link.",
  "affiliate.signup.firstName": "First name",
  "affiliate.signup.lastName": "Last name",
  "affiliate.signup.email": "Email address",
  "affiliate.signup.password": "Password",
  "affiliate.signup.submit": "Create affiliate account",
  "affiliate.signup.submitting": "Creating your account…",
  "affiliate.signup.google": "Sign up with Google",
  "affiliate.signup.or": "or",
  "affiliate.signup.haveAccount": "Already have an account?",
  "affiliate.signup.signIn": "Sign in",
  "affiliate.signup.errorGeneric": "Could not create your account. Check your details and try again.",
  "affiliate.signup.verifyNotice":
    "Your account was created. Check your inbox to verify your email address, then sign in to open your affiliate dashboard.",
  "affiliate.signup.googleNotice":
    "Your affiliate account is ready. Continue to your dashboard.",
  "affiliate.signup.continueToDashboard": "Continue to your dashboard",
  "affiliate.signup.thresholdNote":
    "Payouts are sent monthly once your balance reaches €{minimum}. Below that, earnings roll over automatically.",

  // Portal — overview
  "affiliate.overview.title": "Welcome back, {name}",
  "affiliate.overview.subtitle": "Here is how your referrals are performing.",
  "affiliate.overview.referralCardTitle": "Your referral link",
  "affiliate.overview.referralCardHint":
    "Clients who sign up through this link are attributed to you for life.",
  "affiliate.overview.copyLink": "Copy link",
  "affiliate.overview.copied": "Copied",
  "affiliate.overview.statPending": "Pending review",
  "affiliate.overview.statPendingHint": "Estimated, from orders still in the review window",
  "affiliate.overview.statPayable": "Payable balance",
  "affiliate.overview.statPayableHint": "Completed orders, awaiting the next payout",
  "affiliate.overview.statPaid": "Total paid",
  "affiliate.overview.statPaidHint": "Lifetime payouts",
  "affiliate.overview.statReferrals": "Referred clients",
  "affiliate.overview.statCompletedOrders": "Orders completed",
  "affiliate.overview.statCompletedOrdersHint": "Completed orders from your referrals",
  "affiliate.overview.recentTitle": "Recent commissions",
  "affiliate.overview.viewAll": "View all commissions",
  "affiliate.overview.emptyTitle": "Share your link to start earning",
  "affiliate.overview.emptyBody":
    "No referrals yet. Copy your personal link and share it with people moving to Germany — you earn {rate}% of every completed order they place.",
  "affiliate.overview.howItWorks": "How it works",
  "affiliate.overview.step1": "Share your personal referral link",
  "affiliate.overview.step2": "A client signs up through your link",
  "affiliate.overview.step3": "You earn {rate}% when their order completes",
  "affiliate.overview.thresholdProgress": "{amount} of {minimum} reached",
  "affiliate.overview.thresholdHint":
    "Payouts are sent in the first week of each month once your balance reaches {minimum}. Until then, your earnings roll over automatically.",

  // Portal — commissions
  "affiliate.commissions.title": "Commissions",
  "affiliate.commissions.subtitle":
    "Every completed order from your referred clients earns you {rate}%. Client names are never shown.",
  "affiliate.commissions.filterAll": "All",
  "affiliate.commissions.filterPending": "Pending",
  "affiliate.commissions.filterPayable": "Payable",
  "affiliate.commissions.filterPaid": "Paid",
  "affiliate.commissions.filterClawedBack": "Reversed",
  "affiliate.commissions.colDate": "Date",
  "affiliate.commissions.colService": "Service",
  "affiliate.commissions.colOrderAmount": "Order amount",
  "affiliate.commissions.colCommission": "Commission",
  "affiliate.commissions.colStatus": "Status",
  "affiliate.commissions.empty":
    "No commissions match this filter yet. Commissions appear here once a referred client's order completes.",
  "affiliate.commissions.privacyNote":
    "For privacy, affiliates only see the service title — never client names or contact details.",

  // Portal — referrals (ADR 0018 D1)
  "affiliate.referrals.title": "Your referrals",
  "affiliate.referrals.subtitle":
    "People who joined Germany Assist through your link. Names and contact details are never shown.",
  "affiliate.referrals.summarySignups": "Total signups",
  "affiliate.referrals.summaryOrders": "Orders placed",
  "affiliate.referrals.summaryCompleted": "Orders completed",
  "affiliate.referrals.summaryConversion": "Conversion rate",
  "affiliate.referrals.listTitle": "Referral activity",
  "affiliate.referrals.privacyNote": "Anonymous by design — no names or emails.",
  "affiliate.referrals.colSignedUp": "Signed up",
  "affiliate.referrals.colOrders": "Orders",
  "affiliate.referrals.colCompleted": "Completed",
  "affiliate.referrals.colCommission": "Commission",
  "affiliate.referrals.colStatus": "Status",
  "affiliate.referrals.status.active": "Active",
  "affiliate.referrals.status.signed_up": "Signed up",
  "affiliate.referrals.emptyTitle": "No referrals yet",
  "affiliate.referrals.emptyBody":
    "Share your link to see your referrals here. You'll get a notification each time someone signs up.",
  "affiliate.referrals.timeToday": "Today",
  "affiliate.referrals.timeYesterday": "Yesterday",
  "affiliate.referrals.timeDaysAgo": "{count} days ago",
  "affiliate.referrals.timeWeeksAgo": "{count} weeks ago",
  "affiliate.referrals.timeMonthsAgo": "{count} months ago",
  "affiliate.referrals.timeYearsAgo": "{count} years ago",

  // Portal — payouts
  "affiliate.payouts.title": "Payouts",
  "affiliate.payouts.subtitle":
    "Your bank details and monthly payout history. Payouts are automatic — you cannot request an early payout.",
  "affiliate.payouts.thresholdTitle": "Payout threshold",
  "affiliate.payouts.thresholdBody":
    "Payouts are sent in the first week of each month once your balance reaches {minimum}. Until then, your earnings roll over automatically — nothing is lost.",
  "affiliate.payouts.progressLabel": "{amount} of {minimum} reached",
  "affiliate.payouts.methodTitle": "Payout method",
  "affiliate.payouts.methodHint":
    "Payouts are sent by SEPA bank transfer. Add a SEPA-zone IBAN to receive your money.",
  "affiliate.payouts.bank": "Bank name",
  "affiliate.payouts.iban": "IBAN",
  "affiliate.payouts.holder": "Account holder",
  "affiliate.payouts.save": "Save bank details",
  "affiliate.payouts.saving": "Saving…",
  "affiliate.payouts.saved": "Bank details saved.",
  "affiliate.payouts.sepaNote":
    "Only SEPA-zone IBANs are supported in v1. International (SWIFT) payouts are a follow-up.",
  "affiliate.payouts.historyTitle": "Payout history",
  "affiliate.payouts.colPeriod": "Period",
  "affiliate.payouts.colAmount": "Amount",
  "affiliate.payouts.colStatus": "Status",
  "affiliate.payouts.colReference": "Reference",
  "affiliate.payouts.colDate": "Date",
  "affiliate.payouts.emptyHistory": "No payouts yet. Your first payout appears here once your balance reaches {minimum}.",

  // Portal — guide
  "affiliate.guide.title": "Affiliate guide",
  "affiliate.guide.subtitle": "How the affiliate program works, in plain terms.",
  "affiliate.guide.section1Title": "How attribution works",
  "affiliate.guide.section1Body":
    "Your personal link (germany-assist.com/r/<code>) stores a 30-day first-touch cookie. When a client signs up through it, they are attributed to you — the first link wins and attribution is never overwritten. Existing accounts are not attributed retroactively.",
  "affiliate.guide.section2Title": "When you earn",
  "affiliate.guide.section2Body":
    "You earn {rate}% of the total order amount on every completed order from your referred clients — for the lifetime of the attribution, not just the first order. An order completes after the 14-day review window passes with no dispute, the same moment providers become payable.",
  "affiliate.guide.section3Title": "Payout threshold and rollover",
  "affiliate.guide.section3Body":
    "No money is sent until your balance reaches {minimum}. Below the threshold your earnings roll over month to month automatically. Once reached, payouts are batched at the beginning of the following month and sent after admin approval.",
  "affiliate.guide.section4Title": "Refunds and clawbacks",
  "affiliate.guide.section4Body":
    "If an order is refunded after your commission was created, the commission is reversed (clawed back) and shown as “Reversed” in your commission list.",
  "affiliate.guide.section5Title": "Bank details and SEPA",
  "affiliate.guide.section5Body":
    "Payouts require a SEPA-zone IBAN. Affiliates based outside the SEPA zone cannot receive payouts in v1; international transfers are a planned follow-up. Your bank details are only visible to you and platform admins.",
  "affiliate.guide.section6Title": "Referrals and notifications",
  "affiliate.guide.section6Body":
    "The Referrals page shows everyone who signed up through your link — signup time, orders placed, and commission generated. Names and contact details are never shown. You get an email and in-app notification each time someone signs up through your link. When you share your link on social media, it displays a professional Germany Assist preview image.",

  // Status badges
  "affiliate.status.pending": "Pending",
  "affiliate.status.payable": "Payable",
  "affiliate.status.paid": "Paid",
  "affiliate.status.clawed_back": "Reversed",
  "affiliate.status.active": "Active",
  "affiliate.status.suspended": "Suspended",
  "affiliate.status.terminated": "Terminated",
  "affiliate.status.skipped": "On hold",
  "affiliate.status.failed": "Failed",
  "affiliate.status.processing": "Processing",
  "affiliate.status.revoked": "Revoked",
  "affiliate.status.accepted": "Accepted",

  // Admin — /dashboard/affiliates
  "affiliate.admin.title": "Affiliates",
  "affiliate.admin.subtitle":
    "Invite-only referral partners, their commissions and monthly payout batches.",
  "affiliate.admin.tabAffiliates": "Affiliates",
  "affiliate.admin.tabBatches": "Payout batches",
  "affiliate.admin.tabInvites": "Invite links",
  "affiliate.admin.colName": "Name",
  "affiliate.admin.colEmail": "Email",
  "affiliate.admin.colReferralCode": "Referral code",
  "affiliate.admin.colStatus": "Status",
  "affiliate.admin.colReferrals": "Referrals",
  "affiliate.admin.colLifetime": "Lifetime commissions",
  "affiliate.admin.colBalance": "Payable balance",
  "affiliate.admin.colRate": "Rate",
  "affiliate.admin.colPeriod": "Period",
  "affiliate.admin.colAmount": "Amount",
  "affiliate.admin.colReference": "Reference",
  "affiliate.admin.colAffiliate": "Affiliate",
  "affiliate.admin.colDate": "Date",
  "affiliate.admin.colCode": "Invite code",
  "affiliate.admin.colCreated": "Created",
  "affiliate.admin.filterAll": "All",
  "affiliate.admin.filterActive": "Active",
  "affiliate.admin.filterSuspended": "Suspended",
  "affiliate.admin.filterTerminated": "Terminated",
  "affiliate.admin.emptyAffiliates": "No affiliates yet. Generate an invite link to add the first one.",
  "affiliate.admin.emptyBatches": "No payout batches yet. Batches are generated automatically on the 1st of each month.",
  "affiliate.admin.emptyInvites": "No invite links yet.",
  "affiliate.admin.detailTitle": "Affiliate detail",
  "affiliate.admin.referralsTitle": "Referred clients",
  "affiliate.admin.commissionsTitle": "Commission history",
  "affiliate.admin.batchesTitle": "Payout batches",
  "affiliate.admin.payoutMethodTitle": "Payout method",
  "affiliate.admin.noPayoutMethod": "No bank details on file.",
  "affiliate.admin.actionSuspend": "Suspend",
  "affiliate.admin.actionReactivate": "Reactivate",
  "affiliate.admin.actionTerminate": "Terminate",
  "affiliate.admin.statusUpdated": "Affiliate status updated.",
  "affiliate.admin.markPaid": "Mark as paid",
  "affiliate.admin.markFailed": "Mark as failed",
  "affiliate.admin.reference": "Bank transfer reference",
  "affiliate.admin.referenceRequired": "A bank transfer reference is required.",
  "affiliate.admin.adminNote": "Admin note",
  "affiliate.admin.noteRequired": "A note is required when marking a payout as failed.",
  "affiliate.admin.batchUpdated": "Payout batch updated.",
  "affiliate.admin.inviteTitle": "Generate invite link",
  "affiliate.admin.inviteHint":
    "Invite links are the only way to create an affiliate account. The program is not publicly advertised.",
  "affiliate.admin.inviteEmail": "Email (optional — targeted invite)",
  "affiliate.admin.inviteRate": "Commission rate override (default 1%)",
  "affiliate.admin.inviteGenerate": "Generate invite",
  "affiliate.admin.inviteGenerating": "Generating…",
  "affiliate.admin.inviteCreated": "Invite link created.",
  "affiliate.admin.inviteCopy": "Copy signup link",
  "affiliate.admin.inviteCopied": "Copied",
  "affiliate.admin.inviteRevoke": "Revoke",
  "affiliate.admin.inviteRevoked": "Invite revoked.",
  "affiliate.admin.superOnlyNote":
    "Invite links and affiliate status changes are restricted to super admins.",
  "affiliate.admin.closeDetail": "Close detail",
};

export default messages;
