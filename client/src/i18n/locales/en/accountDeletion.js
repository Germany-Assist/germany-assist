const messages = {
  "accountDeletion.section.title": "Danger zone",
  "accountDeletion.section.description":
    "Close and delete your account after a 14-day waiting period. Your account is deactivated immediately, personal data is anonymized after the waiting period, and financial records are kept pseudonymized for legal retention.",
  "accountDeletion.section.loading": "Checking your account deletion status…",
  "accountDeletion.section.unavailable": "Account deletion is temporarily unavailable.",
  "accountDeletion.section.unavailableHint":
    "We could not load your account deletion status. Try again in a moment.",
  "accountDeletion.intro.warningTitle": "Before you delete your account",
  "accountDeletion.intro.warningBody":
    "This action cannot be undone once the 14-day waiting period ends. Your personal data is anonymized after deletion; some financial records must be retained pseudonymized by law.",
  "accountDeletion.intro.bullet1":
    "Your account is deactivated immediately. Your public profile and services are hidden, and new orders, chats, bookings and events are blocked.",
  "accountDeletion.intro.bullet2":
    "You have 14 days to change your mind. Cancelling during the waiting period restores your account immediately.",
  "accountDeletion.intro.bullet3":
    "After 14 days we anonymize your personal data. Financial records such as orders, invoices, payouts, withdrawals and disputes are retained pseudonymized for legal retention.",
  "accountDeletion.intro.bullet4":
    "You cannot request deletion while you have an available balance, a pending withdrawal, open orders or disputes, or unresolved organisation obligations.",
  "accountDeletion.startButton": "Delete account",
  "accountDeletion.providerFinanceLink": "Open finance",
  "accountDeletion.submittedNotice":
    "Account deletion scheduled. Your account is now deactivated; you can cancel before the deletion date.",
  "accountDeletion.cancelledNotice":
    "Account deletion cancelled. Your account is active again.",
  "accountDeletion.cancelButton": "Cancel deletion",
  "accountDeletion.cancelConfirmText":
    "Cancel the deletion request now? Your account will be restored immediately and your deletion date is cleared.",
  "accountDeletion.cancelKeep": "Keep deletion",
  "accountDeletion.cancelConfirm": "Yes, cancel deletion",
  "accountDeletion.cancelling": "Cancelling deletion…",
  "accountDeletion.admin.body":
    "Self-service account deletion is not available for admin accounts.",
  "accountDeletion.admin.hint":
    "Admin and super admin accounts cannot use the self-service deletion flow. Removing an admin account requires a manual, audited procedure handled by a super admin or the operations team. Contact your super admin or support if you need an admin account removed.",
  "accountDeletion.status.scheduled": "Deletion scheduled",
  "accountDeletion.status.blocked": "Deletion blocked — action needed",
  "accountDeletion.status.cancelled": "Deletion cancelled",
  "accountDeletion.status.completed": "Deletion completed",
  "accountDeletion.status.deletionDate": "Deletion date and time",
  "accountDeletion.status.timeRemainingLabel": "Time remaining",
  "accountDeletion.status.requestedAt": "Requested on",
  "accountDeletion.status.reason": "Reason",
  "accountDeletion.status.note": "Your note",
  "accountDeletion.status.scheduledBody":
    "Your account is deactivated now. You can still sign in and cancel before the deletion date.",
  "accountDeletion.status.blockedNotice":
    "Deletion is paused until the blockers below are resolved. Resolving them and submitting a new request restarts the 14-day waiting period.",
  "accountDeletion.status.blockedReason": "Blocked reason",
  "accountDeletion.status.blockersTitle": "Current blockers",
  "accountDeletion.status.resubmitButton":
    "Resolve blockers and submit again",
  "accountDeletion.status.completedBody":
    "This account has been deleted and anonymized. Financial records remain pseudonymized for legal retention.",
  "accountDeletion.status.notAvailable": "Not available",
  "accountDeletion.status.dueSoon": "Deletion is due shortly",
  "accountDeletion.status.localTimeHint":
    "Times are shown in your local timezone.",
  "accountDeletion.reason.label": "Reason for deletion",
  "accountDeletion.reason.required": "Choose a reason.",
  "accountDeletion.reason.noteLabel": "Additional details",
  "accountDeletion.reason.noteOptional":
    "Optional — helps us understand your experience.",
  "accountDeletion.reason.noteRequired":
    "Required when you choose “Other”.",
  "accountDeletion.reason.notePlaceholder": "Tell us what happened…",
  "accountDeletion.reason.sensitiveWarning":
    "Do not include sensitive details such as ID numbers, health information, passwords or payment data. Your note is visible to admins and stored in the audit log.",
  "accountDeletion.reason.counter": "{count}/500 characters",
  "accountDeletion.reason.noteRequiredError":
    "Describe your reason in the details field.",
  "accountDeletion.reason.noteTooLong": "Use 500 characters or fewer.",
  "accountDeletion.reason.no_longer_needed": "I no longer need the account",
  "accountDeletion.reason.privacy_concern": "Privacy concerns",
  "accountDeletion.reason.too_expensive": "Too expensive",
  "accountDeletion.reason.switched_service":
    "I switched to another service",
  "accountDeletion.reason.other": "Other",
  "accountDeletion.dialog.title": "Delete your account",
  "accountDeletion.dialog.description":
    "This takes four short steps. Nothing is deleted until the 14-day waiting period ends.",
  "accountDeletion.dialog.close": "Close account deletion dialog",
  "accountDeletion.dialog.precheckLoading":
    "Checking balances, withdrawals and open items…",
  "accountDeletion.dialog.submit": "Request account deletion",
  "accountDeletion.dialog.submitting": "Submitting request…",
  "accountDeletion.steps.ariaLabel": "Account deletion steps",
  "accountDeletion.steps.progress": "Step {current} of {total}",
  "accountDeletion.step1.label": "Reason",
  "accountDeletion.step1.title": "Consequences and reason",
  "accountDeletion.step1.description":
    "Read what happens before you continue.",
  "accountDeletion.step2.label": "Blockers",
  "accountDeletion.step2.title": "Clear blockers and balances",
  "accountDeletion.step2.description":
    "The server checks your balance, withdrawals, open orders and disputes before deletion can be scheduled.",
  "accountDeletion.step3.label": "Confirm",
  "accountDeletion.step3.title": "Confirm and verify your identity",
  "accountDeletion.step3.description":
    "Type the confirmation phrase, acknowledge what happens and re-authenticate.",
  "accountDeletion.step4.label": "Review",
  "accountDeletion.step4.title": "Review and submit",
  "accountDeletion.step4.description":
    "Check the summary. The 14-day waiting period starts when the request is accepted.",
  "accountDeletion.blockers.clearTitle": "No blockers found",
  "accountDeletion.blockers.clearBody":
    "You can continue to confirmation.",
  "accountDeletion.blockers.amountLabel": "Amount",
  "accountDeletion.blockers.openFinance": "Open finance",
  "accountDeletion.blockers.checkAgain": "Check again",
  "accountDeletion.blockers.availableBalance": "Available balance",
  "accountDeletion.blockers.notEligible":
    "Deletion is not available for this account right now. Contact support if you need help.",
  "accountDeletion.blockers.recentAuthLock":
    "For your security, deletion stays locked until {date} after a recent security change.",
  "accountDeletion.blockerMessages.available_balance":
    "You still have an available balance. Withdraw or settle it before deleting your account.",
  "accountDeletion.blockerMessages.pending_withdrawal":
    "A withdrawal is still being processed. Wait until it is paid.",
  "accountDeletion.blockerMessages.open_orders":
    "You have {count} open order(s). Wait until they are completed, cancelled or refunded.",
  "accountDeletion.blockerMessages.open_disputes":
    "You have {count} open dispute(s). Wait until they are resolved.",
  "accountDeletion.blockerMessages.pending_earnings":
    "You still have unsettled pending earnings. Wait for them to settle or withdraw them first.",
  "accountDeletion.blockerMessages.provider_org":
    "Your organisation still has remaining team members, active services or active events. Remove, transfer or close them first.",
  "accountDeletion.blockerMessages.pending_request":
    "A deletion request is already pending for this account.",
  "accountDeletion.blockerMessages.auth_change_lock":
    "A recent password or two-factor change locks account deletion for 24 hours. Please try again after the lock expires.",
  "accountDeletion.blockerMessages.admin_not_eligible":
    "Administrator accounts cannot use self-service account deletion. Contact operations for a manual audited procedure.",
  "accountDeletion.blockerMessages.missing_user":
    "The account record could not be found.",
  "accountDeletion.blockers.unknown":
    "This item must be resolved before deletion can be scheduled.",
  "accountDeletion.blockers.nextDisabled":
    "Resolve every blocker above to continue.",
  "accountDeletion.blockers.finalBalanceTitle":
    "Final-balance withdrawal available",
  "accountDeletion.blockers.finalBalanceBody":
    "Your available balance is below the €50 minimum for a regular withdrawal. You can request a final-balance withdrawal for the full amount. Deletion stays blocked until that withdrawal is marked as paid.",
  "accountDeletion.blockers.finalBalanceButton":
    "Request final-balance withdrawal",
  "accountDeletion.blockers.finalBalanceRequesting":
    "Requesting withdrawal…",
  "accountDeletion.blockers.finalBalanceRequested":
    "Final-balance withdrawal requested. Deletion stays blocked until an admin marks the withdrawal as paid.",
  "accountDeletion.blockers.finalBalanceError":
    "Could not request the final-balance withdrawal. Try again.",
  "accountDeletion.blockers.finalBalanceNoPayout":
    "Add your payout details in finance before requesting the final-balance withdrawal.",
  "accountDeletion.confirm.phrase": "DELETE MY ACCOUNT",
  "accountDeletion.confirm.phraseTitle": "Type the confirmation phrase",
  "accountDeletion.confirm.phraseHint":
    "Type {phrase} exactly to confirm.",
  "accountDeletion.confirm.phraseLabel": "Confirmation phrase",
  "accountDeletion.confirm.phraseMismatch":
    "Enter the confirmation phrase exactly as shown.",
  "accountDeletion.confirm.ackTitle": "Confirm you understand",
  "accountDeletion.confirm.ackGrace":
    "I understand there is a 14-day waiting period before my account is deleted.",
  "accountDeletion.confirm.ackDeactivation":
    "I understand my account is deactivated immediately and new orders, chats, bookings and events are blocked.",
  "accountDeletion.confirm.ackFinancial":
    "I understand that financial records such as orders, invoices, payouts, withdrawals and disputes are retained pseudonymized for legal retention.",
  "accountDeletion.confirm.ackError":
    "Acknowledge all three statements to continue.",
  "accountDeletion.confirm.reauthTitle": "Re-authenticate to continue",
  "accountDeletion.confirm.passwordLabel": "Current password",
  "accountDeletion.confirm.passwordHint":
    "Confirm your current account password.",
  "accountDeletion.confirm.passwordRequired": "Enter your current password.",
  "accountDeletion.confirm.emailCodeLabel": "Email verification code",
  "accountDeletion.confirm.emailCodeHint":
    "Send a one-time code to your email and enter it here.",
  "accountDeletion.confirm.emailCodeRequired":
    "Enter the email verification code.",
  "accountDeletion.confirm.sendCode": "Send code",
  "accountDeletion.confirm.sendingCode": "Sending code…",
  "accountDeletion.confirm.resendCode": "Send a new code",
  "accountDeletion.confirm.codeSent":
    "Verification code sent to your email.",
  "accountDeletion.confirm.codeSendError":
    "Could not send the verification code. Try again.",
  "accountDeletion.confirm.totpLabel": "Authenticator code",
  "accountDeletion.confirm.totpHint":
    "Enter the 6-digit code from your authenticator app.",
  "accountDeletion.confirm.totpRequired": "Enter your authenticator code.",
  "accountDeletion.confirm.totpFormat":
    "Enter the 6-digit code from your authenticator app.",
  "accountDeletion.review.summaryTitle": "Request summary",
  "accountDeletion.review.reason": "Reason",
  "accountDeletion.review.note": "Additional details",
  "accountDeletion.review.deletionDate": "Deletion date (local time)",
  "accountDeletion.review.deletionDateHint":
    "Calculated from now plus the 14-day waiting period. The server confirms the exact time when you submit.",
  "accountDeletion.review.consequencesTitle": "What happens next",
  "accountDeletion.review.consequence1":
    "Your account is deactivated immediately after the request is accepted.",
  "accountDeletion.review.consequence2":
    "You have 14 days to cancel deletion from this page or the dashboard banner.",
  "accountDeletion.review.consequence3":
    "After 14 days, your personal data is anonymized. Financial records stay pseudonymized for legal retention.",
  "accountDeletion.review.consequence4":
    "If a new blocker appears before deletion, deletion pauses and you will be asked to resolve it and resubmit.",
  "accountDeletion.review.noNote": "No additional details",
  "accountDeletion.banner.scheduledTitle":
    "Your account is scheduled for deletion",
  "accountDeletion.banner.blockedTitle": "Account deletion is blocked",
  "accountDeletion.banner.scheduledBody":
    "Deletion date: {date}. Your account is deactivated until then; cancel any time to restore it.",
  "accountDeletion.banner.blockedBody":
    "Deletion is paused until you resolve the blocker. Scheduled date on record: {date}.",
  "accountDeletion.banner.viewDetails": "View details",
  "accountDeletion.banner.dismiss": "Dismiss",
  "accountDeletion.errors.cancel":
    "Could not cancel the deletion request. Try again.",
  "accountDeletion.errors.submit":
    "Could not submit the deletion request. Try again.",
  "accountDeletion.errors.blocked":
    "Resolve the blockers below before requesting deletion.",
  "accountDeletion.errors.precheck":
    "Could not check deletion requirements. Try again.",
};

export default messages;
