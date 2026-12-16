const messages = {
  "admin.common.view": "View",
  "admin.common.edit": "Edit",
  "admin.common.delete": "Delete",
  "admin.common.refresh": "Refresh",
  "admin.common.action": "Action",
  "admin.common.status": "Status",
  "admin.common.couldNotLoad": "Could not load",
  "admin.common.serverError": "Internal server error.",
  "admin.common.enterReason": "Enter reason…",

  "admin.status.all": "All",
  "admin.status.active": "Active",
  "admin.status.completed": "Completed",
  "admin.status.cancelled": "Cancelled",
  "admin.status.archived": "Archived",
  "admin.status.pending": "Pending",
  "admin.status.approved": "Approved",
  "admin.status.rejected": "Rejected",
  "admin.status.draft": "Draft",
  "admin.status.paused": "Paused",
  "admin.status.unverified": "Unverified",
  "admin.status.notVerified": "Not verified",
  "admin.status.pendingReview": "Pending review",
  "admin.status.unknown": "Unknown",

  "admin.general.title": "Admin overview",
  "admin.general.subtitle":
    "A live snapshot of services, orders, finance and the approvals waiting for your team.",
  "admin.general.loading": "Loading admin overview",
  "admin.general.loadingSubtitle":
    "Loading platform activity and approvals…",
  "admin.general.unavailableTitle": "Overview unavailable",
  "admin.general.unavailableBody":
    "The admin statistics could not be loaded. Check your connection and try again.",
  "admin.general.partialError":
    "Some statistics could not be loaded. The affected cards show “—”.",
  "admin.general.overviewAria": "Platform overview",
  "admin.general.servicesHint": "{live} live · {pending} pending",
  "admin.general.orderTotal": "Order total",
  "admin.general.disputesAwaiting": "{count} disputes awaiting resolution",
  "admin.general.usersHint": "Admins, clients and providers",
  "admin.general.heldInEscrowAmount": "{amount} held in escrow",
  "admin.general.pendingDesc": "Work that is waiting on an admin decision.",
  "admin.general.waiting": "{count} waiting",
  "admin.general.allClear": "All clear",
  "admin.general.noApprovals": "No approvals waiting",
  "admin.general.noApprovalsHint":
    "New service submissions and verification requests will appear here.",
  "admin.general.serviceApprovals": "Service approvals",
  "admin.general.serviceApprovalsHint":
    "New services waiting to go live.",
  "admin.general.verificationRequests": "Verification requests",
  "admin.general.verificationRequestsHint":
    "Provider identity and category checks.",
  "admin.general.platformFinance": "Platform finance",
  "admin.general.financeUnavailable":
    "Finance statistics are unavailable.",
  "admin.general.grossRevenue": "Gross revenue",
  "admin.general.heldInEscrow": "Held in escrow",
  "admin.general.openFinance": "Open finance",
  "admin.general.servicesUnavailable":
    "Service statistics are unavailable.",
  "admin.general.total": "Total",
  "admin.general.live": "Live",
  "admin.general.manageServices": "Manage services",
  "admin.general.verificationQueue": "Verification queue",
  "admin.general.verificationUnavailable":
    "Verification statistics are unavailable.",
  "admin.general.pendingVerification": "pending verification request(s)",
  "admin.general.reviewRequests": "Review requests",
  "admin.general.quickActions": "Quick actions",
  "admin.general.manageUsers": "Manage users",
  "admin.general.reviewOrders": "Review orders",
  "admin.general.serviceProviders": "Service providers",

  "admin.events.create": "Create event",
  "admin.events.subtitle":
    "Create and manage the free live sessions shown to providers and clients.",
  "admin.events.validation.title": "Add an event title.",
  "admin.events.validation.description":
    "Description must be at least 100 characters.",
  "admin.events.validation.date": "Choose the event date.",
  "admin.events.validation.startTime": "Choose the start time.",
  "admin.events.validation.deadline": "Choose the registration deadline.",
  "admin.events.validation.deadlineAfterDate":
    "The deadline must be on or before the event date.",
  "admin.events.validation.link":
    "Enter a valid event link (https://…).",
  "admin.events.validation.capacity":
    "Capacity must be a whole number between 1 and 500.",
  "admin.events.validation.thumbnail":
    "Upload a JPG, PNG or WebP image (max 5 MB).",
  "admin.events.validation.recording":
    "Recording link must be a valid http:// or https:// URL.",
  "admin.events.updated": "Event updated.",
  "admin.events.published": "Event published.",
  "admin.events.markedCancelled": "Event marked cancelled.",
  "admin.events.markedArchived": "Event marked archived.",
  "admin.events.markedCompleted": "Event marked completed.",
  "admin.events.markedActive": "Event marked active.",
  "admin.events.stats.active": "Active events",
  "admin.events.stats.activeHint": "Open for registration",
  "admin.events.stats.registrations": "Total registrations",
  "admin.events.stats.allTime": "All time",
  "admin.events.stats.recordings": "Completed sessions",
  "admin.events.count": "{count} event(s)",
  "admin.events.adminOnly":
    "Only admins can publish or edit platform events.",
  "admin.events.loading": "Loading events…",
  "admin.events.emptyTitle": "No events in this view",
  "admin.events.emptyText":
    "Publish a free session for providers and clients.",
  "admin.events.table.event": "Event",
  "admin.events.table.dateTime": "Date & time",
  "admin.events.table.capacity": "Capacity",
  "admin.events.table.actions": "Actions",
  "admin.events.editTitle": "Edit event",
  "admin.events.publishHint":
    "Published immediately to providers and clients.",
  "admin.events.fields.title": "Event title",
  "admin.events.fields.titleHint": "{count}/80 characters",
  "admin.events.fields.titlePlaceholder":
    "e.g. How to apply for a German student visa",
  "admin.events.fields.description": "Description",
  "admin.events.fields.descriptionHint":
    "{count}/2000 · minimum 100 characters",
  "admin.events.fields.descriptionPlaceholder":
    "Agenda, target audience and outcome",
  "admin.events.fields.date": "Date",
  "admin.events.fields.startTime": "Start time",
  "admin.events.fields.timezone": "Timezone",
  "admin.events.fields.deadline": "Registration deadline",
  "admin.events.fields.capacity": "Max participants",
  "admin.events.fields.pricing": "Pricing",
  "admin.events.fields.pricingHint": "All events are free.",
  "admin.events.fields.freeValue": "FREE — €0.00",
  "admin.events.fields.link": "Event link",
  "admin.events.fields.linkHint": "Zoom, Teams or another session link.",
  "admin.events.fields.thumbnail": "Event image",
  "admin.events.fields.thumbnailHint":
    "Optional · upload a JPG, PNG or WebP image (max 5 MB, 4:3 looks best).",
  "admin.events.fields.notes": "Notes for attendees",
  "admin.events.fields.notesHint": "{count}/500 characters",
  "admin.events.fields.recordingUrl": "Recording URL",
  "admin.events.fields.recordingUrlHint":
    "Optional · publish the session recording for attendees after it ends.",
  "admin.events.fields.notesPlaceholder":
    "Anything attendees should prepare",
  "admin.events.publish": "Publish event",
  "admin.events.freeBadge": "FREE",
  "admin.events.alwaysRecorded": "Recording included",
  "admin.events.host": "Host",
  "admin.events.notes": "Notes",
  "admin.events.registeredOf": "{registered} / {capacity} registered",
  "admin.events.openLink": "Open link",
  "admin.events.markCompleted": "Mark completed",
  "admin.events.cancelEvent": "Cancel event",
  "admin.events.archive": "Archive",
  "admin.events.reactivate": "Reactivate",

  "admin.finance.title": "Finance",
  "admin.finance.subtitle": "Operational Ledger & Payouts",
  "admin.finance.table.transaction": "Transaction",
  "admin.finance.table.netPayout": "Net Payout",
  "admin.finance.grossVolume": "Gross Volume",
  "admin.finance.grossVolumeHint": "Total revenue generated",
  "admin.finance.safetyEscrow": "Safety Escrow",
  "admin.finance.escrowHint": "Held for 7-day window",
  "admin.finance.disputed": "Disputed",
  "admin.finance.disputedHint": "Orders under review",
  "admin.finance.allStatuses": "All Statuses",
  "admin.finance.allTypes": "All Types",
  "admin.finance.oneTime": "One-Time",
  "admin.finance.timeline": "Timeline",
  "admin.finance.onlyDisputed": "Only Disputed",

  "admin.orders.viewService": "View Service",
  "admin.orders.viewTimeline": "View Timeline",
  "admin.orders.subtitle":
    "Every order, buyer, provider and dispute status across the platform.",
  "admin.orders.type": "Order type",
  "admin.orders.count": "{count} order(s)",
  "admin.orders.clearFilters": "Clear filters",
  "admin.orders.emptyTitle": "No orders match this view",
  "admin.orders.emptyDescription":
    "Adjust the status, type or disputed filter to see more orders.",
  "admin.orders.table.order": "Order",
  "admin.orders.table.service": "Service",
  "admin.orders.table.buyer": "Buyer",
  "admin.orders.table.amount": "Amount",
  "admin.orders.table.dispute": "Dispute",
  "admin.orders.untitled": "Untitled service",

  "admin.services.title": "Admin Services Console",
  "admin.services.auditSubtitle": "Audit Service",
  "admin.services.statusUpdated": "Service status updated to: {status}.",
  "admin.services.updateFailed": "Update Failed",
  "admin.services.rejectionHistory": "Rejection History",
  "admin.services.noRejectionReason": "No rejection reason provided.",
  "admin.services.rejectPrompt":
    "Please enter a reason for rejecting this service.",
  "admin.services.confirmStatus":
    "Are you sure you want to set this service to {status}?",
  "admin.services.confirmApproval": "Confirm Approval",
  "admin.services.rejectService": "Reject Service",
  "admin.services.table.serviceProvider": "Service & Provider",
  "admin.services.table.inventory": "Inventory Details",
  "admin.services.untitled": "Untitled Service",
  "admin.services.unknownProvider": "Unknown Provider",
  "admin.services.reason": "Reason: {reason}",
  "admin.services.approve": "Approve",
  "admin.services.reject": "Reject",
  "admin.services.history": "History",
  "admin.services.pause": "Pause",
  "admin.services.resume": "Resume",
  "admin.services.confirmPause": "Confirm pause",
  "admin.services.confirmResume": "Confirm resume",
  "admin.services.restored": "Service restored.",
  "admin.services.restore": "Restore",
  "admin.services.restorePrompt":
    "Restore this archived service so it is available to clients again?",
  "admin.services.metrics.total": "Total Services",
  "admin.services.metrics.live": "Live Services",
  "admin.services.searchPlaceholder": "Search services by title…",
  "admin.services.filters.drafts": "Drafts",

  "admin.serviceReview.eyebrow": "Service health",
  "admin.serviceReview.title": "Review metrics & dispute history",
  "admin.serviceReview.subtitle":
    "Live review activity for this listing and the provider's wider track record.",
  "admin.serviceReview.unavailableTitle": "Review insights unavailable",
  "admin.serviceReview.unavailableDescription":
    "This profile response did not include review insights. Reload the page or try again later.",
  "admin.serviceReview.serviceEyebrow": "This service",
  "admin.serviceReview.cumulativeTitle": "Cumulative reviews over time",
  "admin.serviceReview.cumulativeDescription":
    "Reviews left for this listing, accumulated by date.",
  "admin.serviceReview.cumulativeLabel": "Cumulative reviews",
  "admin.serviceReview.periodLabel": "Time period",
  "admin.serviceReview.period.30d": "30 days",
  "admin.serviceReview.period.90d": "90 days",
  "admin.serviceReview.period.12m": "12 months",
  "admin.serviceReview.period.all": "All time",
  "admin.serviceReview.serviceTotalLabel": "Service reviews",
  "admin.serviceReview.averageRatingLabel": "Average rating",
  "admin.serviceReview.windowReviews": "{count} in {period}",
  "admin.serviceReview.cumulativeBaseline":
    "Includes {count} earlier review(s) before this period.",
  "admin.serviceReview.noReviewsTitle": "No reviews yet",
  "admin.serviceReview.noReviewsDescription":
    "This listing has not received any reviews.",
  "admin.serviceReview.pendingNoReviewsTitle": "No reviews while in review",
  "admin.serviceReview.pendingNoReviewsDescription":
    "This listing is still pending approval, so clients cannot book or review it yet. The provider's totals and dispute history on this page still cover its other services.",
  "admin.serviceReview.chartAria":
    "Cumulative review count for {service} over the selected period",
  "admin.serviceReview.dataTableSummary": "View review timeline data",
  "admin.serviceReview.dataTableDate": "Date",
  "admin.serviceReview.dataTableCount": "New",
  "admin.serviceReview.dataTableCumulative": "Cumulative",
  "admin.serviceReview.baselineRow": "Start ({date})",
  "admin.serviceReview.providerEyebrow": "Provider footprint",
  "admin.serviceReview.providerTitle": "Provider totals",
  "admin.serviceReview.providerTotalReviews": "Reviews across all categories",
  "admin.serviceReview.approvedServices": "Approved services",
  "admin.serviceReview.totalDisputes": "Disputes",
  "admin.serviceReview.categoriesTitle": "Reviews by category",
  "admin.serviceReview.categoriesDescription":
    "All reviews across this provider's services, grouped by category.",
  "admin.serviceReview.currentCategory": "Current",
  "admin.serviceReview.categoryCount": "{count} review(s)",
  "admin.serviceReview.noCategories": "No provider categories yet.",
  "admin.serviceReview.disputesEyebrow": "Provider escalation",
  "admin.serviceReview.disputesTitle": "Dispute history",
  "admin.serviceReview.disputesDescription":
    "Disputes raised by clients against this provider, newest first.",
  "admin.serviceReview.disputeCount": "{count} dispute(s)",
  "admin.serviceReview.disputesEmptyTitle": "No disputes recorded",
  "admin.serviceReview.disputesEmptyDescription":
    "No client disputes have been opened against this provider.",
  "admin.serviceReview.disputesCapped":
    "Showing the {shown} most recent of {total} disputes.",
  "admin.serviceReview.disputeService": "Service: {service}",
  "admin.serviceReview.disputeClient": "Client: {client}",
  "admin.serviceReview.disputeOrder": "Order #{order}",
  "admin.serviceReview.untitledService": "Untitled service",
  "admin.serviceReview.disputeNoDescription": "No description provided.",
  "admin.serviceReview.disputeResolutionNote": "Resolution note: {note}",
  "admin.serviceReview.disputeResolved": "Resolved {date}",
  "admin.serviceReview.providerLinkHint":
    "opens the public provider profile in a new tab",

  "admin.users.title": "User Registry",
  "admin.users.subtitle": "Manage Credentials & Verification Status",
  "admin.users.table.identity": "Identity",
  "admin.users.table.providerType": "Provider type",
  "admin.users.table.contact": "Contact",
  "admin.users.table.joined": "Joined",
  "admin.users.anonymous": "Anonymous User",
  "admin.users.noPhone": "No Phone",
  "admin.users.verify": "Verify",
  "admin.users.allUsers": "All Users",
  "admin.users.searchPlaceholder": "Search users…",
  "admin.users.loadError": "Users could not be loaded.",
  "admin.users.verifiedNotice": "{name} is now verified.",
  "admin.users.verifyError": "The account could not be verified.",
  "admin.users.detailsTitle": "User details",
  "admin.users.identityVerified": "Identity verified",
  "admin.users.role": "Role",
  "admin.users.providerType.freelancer": "Freelancer provider",
  "admin.users.providerType.company": "Company provider",
  "admin.users.providerType.school": "School provider",

  "admin.createAdmin.title": "Create a new admin",
  "admin.createAdmin.subtitle":
    "Add an admin account that can review services, users, orders, disputes and payouts.",
  "admin.createAdmin.formTitle": "Admin account details",
  "admin.createAdmin.formHint":
    "The admin signs in with this email and password. A verification email is sent immediately.",
  "admin.createAdmin.phoneHint": "Optional contact number for the admin record.",
  "admin.createAdmin.passwordHint":
    "At least 8 characters with uppercase, lowercase, a number and a symbol.",
  "admin.createAdmin.submit": "Create admin",
  "admin.createAdmin.success": "Admin account created for {email}.",
  "admin.createAdmin.successHint":
    "Share the password securely. The admin must verify their email address before the dashboard APIs unlock the account.",
  "admin.createAdmin.backToUsers": "Back to Users",
  "admin.createAdmin.createAnother": "Create another admin",
  "admin.createAdmin.securityNote":
    "Only super admins can create admin accounts. Admin accounts cannot create other admins.",
  "admin.createAdmin.errorTitle": "Admin could not be created",
  "admin.createAdmin.error": "The admin account could not be created.",
  "admin.createAdmin.validation.firstName": "Enter a first name with at least 2 characters.",
  "admin.createAdmin.validation.lastName": "Enter a last name with at least 2 characters.",
  "admin.createAdmin.validation.email": "Enter a valid email address.",
  "admin.createAdmin.validation.passwordLength":
    "The password must be at least 8 characters long.",
  "admin.createAdmin.validation.passwordStrength":
    "The password needs uppercase, lowercase, a number and a symbol.",

  "admin.providers.subtitle":
    "Every service provider profile on the platform, with their verification state and public profile.",
  "admin.providers.new": "New service provider",
  "admin.providers.searchPlaceholder": "Search providers by name, type or location…",
  "admin.providers.filterLabel": "Filter providers by verification",
  "admin.providers.filter.all": "All providers",
  "admin.providers.filter.verified": "Verified",
  "admin.providers.filter.unverified": "Unverified",
  "admin.providers.emptyTitle": "No service providers match",
  "admin.providers.emptyDescription":
    "Adjust the search or filter, or create a new service provider.",
  "admin.providers.table.provider": "Provider",
  "admin.providers.table.type": "Type",
  "admin.providers.table.location": "Location",
  "admin.providers.table.rating": "Rating",
  "admin.providers.deleted": "{name} was deleted.",
  "admin.providers.deleteError": "The service provider could not be deleted.",
  "admin.providers.deleteTitle": "Delete service provider",
  "admin.providers.deleteWarning":
    "Delete {name}? The provider profile is removed from the public catalogue and admin lists.",
  "admin.providers.confirmDelete": "Delete provider",
  "admin.providers.count": "{shown} of {total} providers shown",

  "admin.verification.title": "Verification Center",
  "admin.verification.subtitle":
    "Review and manage service provider compliance requests",
  "admin.verification.table.request": "Request",
  "admin.verification.requestTitle": "Request {id}",
  "admin.verification.providerLabel": "Provider: {id}",
  "admin.verification.unknownSubmitter": "Unknown submitter",
  "admin.verification.viewProfile": "View profile",
  "admin.verification.downloadDocument": "Download document",
  "admin.verification.downloadFailed": "That document could not be downloaded.",
  "admin.verification.table.type": "Verification Type",
  "admin.verification.type.identity": "Identity",
  "admin.verification.type.category": "Category",
  "admin.verification.typeWithCategory": "{type} · {category}",
  "admin.verification.table.attachments": "Attachments",
  "admin.verification.openDocument": "Open Document",
  "admin.verification.openImage": "Open Image",
  "admin.verification.noAssets": "No Assets",
  "admin.verification.status.reviewRequired": "Review Required",
  "admin.verification.status.adminRequested": "Admin requested changes",
  "admin.verification.notes": "Notes",
  "admin.verification.noNotes": "No Notes Available",
  "admin.verification.leaveNote": "Leave a note",
  "admin.verification.submit": "Submit",
  "admin.verification.notePlaceholder": "Submit a note",
  "admin.verification.rejectPrompt":
    "Please provide a reason for rejecting this verification request.",
  "admin.verification.confirmRejection": "Confirm Rejection",
  "admin.verification.typeLabel": "Type:",
  "admin.verification.allTypes": "All Verification Types",
  "admin.verification.statusFilter": "Verification status",
  "admin.verification.empty": "No requests with this status.",
  "admin.verification.statusUpdated": "Request updated: {status}.",
  "admin.verification.identityApprovalRequired":
    "Approve the provider's identity verification first.",

  "admin.provider.newTitle": "New Provider",
  "admin.provider.save": "Save Profile",
  "admin.provider.companyProfile": "Company Profile",
  "admin.provider.intro":
    "This information will be displayed publicly to users. Ensure the details reflect the professional identity of the organization.",
  "admin.provider.generalIdentity": "General Identity",
  "admin.provider.organizationName": "Organization Name",
  "admin.provider.namePlaceholder": "Enter Name…",
  "admin.provider.tagline": "Short Tagline",
  "admin.provider.taglinePlaceholder": "Briefly describe the mission…",
  "admin.provider.description": "Full Description",
  "admin.provider.descriptionPlaceholder":
    "Tell the story of the company…",
  "admin.provider.contactDetails": "Contact Details",
  "admin.provider.security": "Security",
  "admin.provider.disclaimer":
    "By saving this profile, you grant the organization access to the service provider dashboard. Ensure all credentials are secure.",
  "admin.provider.created": "Service provider created successfully.",
  "admin.provider.validation.name":
    "Enter an organisation name with at least 3 characters.",
  "admin.provider.validation.email": "Enter a valid email address.",
  "admin.provider.validation.passwordLength":
    "The password must be at least 8 characters long.",
  "admin.provider.validation.passwordStrength":
    "The password needs uppercase, lowercase, a number and a symbol.",

  "admin.profile.avatarAlt": "Profile",
  "admin.profile.details": "Profile details",
  "admin.profile.dob": "Date of Birth",
  "admin.profile.changeAvatar": "Change profile photo",
  "admin.profile.imageUpdated": "Profile photo updated.",
  "admin.profile.imageUploadError": "The profile photo could not be uploaded.",
  "admin.profile.imageTypeError": "Choose an image file.",
  "admin.profile.imageSizeError": "The image must be 5 MB or smaller.",

  "admin.withdrawals.title": "Withdrawals",
  "admin.withdrawals.subtitle":
    "Review provider withdrawal requests and record test-mode payouts",
  "admin.withdrawals.loading": "Loading withdrawals…",
  "admin.withdrawals.empty": "No withdrawals in this view",
  "admin.withdrawals.emptyHint":
    "Provider requests will appear here once they withdraw available funds.",
  "admin.withdrawals.tableHint":
    "Approve a request before paying it. Record the Stripe test payout reference when you mark it paid.",
  "admin.withdrawals.provider": "Provider",
  "admin.withdrawals.approve": "Approve",
  "admin.withdrawals.markPaid": "Mark paid",
  "admin.withdrawals.reject": "Reject",
  "admin.withdrawals.approveTitle": "Approve withdrawal",
  "admin.withdrawals.payTitle": "Mark withdrawal paid",
  "admin.withdrawals.rejectTitle": "Reject withdrawal",
  "admin.withdrawals.referenceLabel": "Stripe test payout reference",
  "admin.withdrawals.referencePlaceholder": "e.g. po_test_…",
  "admin.withdrawals.note": "Admin note",
  "admin.withdrawals.notePlaceholder":
    "Add context for the provider or the finance team…",
  "admin.withdrawals.approved": "Withdrawal approved.",
  "admin.withdrawals.paid": "Withdrawal marked as paid.",
  "admin.withdrawals.rejected": "Withdrawal rejected.",
  "admin.withdrawals.actionError": "The withdrawal could not be updated.",
  "admin.withdrawals.filter.all": "All",
  "admin.withdrawals.filter.requested": "Requested",
  "admin.withdrawals.filter.processing": "Processing",
  "admin.withdrawals.filter.paid": "Paid",
  "admin.withdrawals.filter.failed": "Failed",
  "admin.withdrawals.filter.cancelled": "Cancelled",

  "admin.disputes.title": "Disputes",
  "admin.disputes.subtitle":
    "Review buyer claims, freeze escrow and resolve with a refund or release",
  "admin.disputes.empty": "No disputes in this view",
  "admin.disputes.emptyHint":
    "Open disputes raised by clients will appear here for review.",
  "admin.disputes.orderLine": "Order #{order} · opened {date}",
  "admin.disputes.providerResponse": "Provider response",
  "admin.disputes.note": "Internal note",
  "admin.disputes.notePlaceholder":
    "Explain the decision for the audit trail and the provider…",
  "admin.disputes.markInReview": "Mark in review",
  "admin.disputes.resolve": "Resolve",
  "admin.disputes.resolveTitle": "Resolve dispute",
  "admin.disputes.resolveWarning":
    "Buyer wins issues a Stripe refund and cancels the provider payout. Provider wins releases escrow.",
  "admin.disputes.resolution": "Resolution",
  "admin.disputes.buyerWon": "Buyer wins — refund the buyer",
  "admin.disputes.providerWon": "Provider wins — release escrow",
  "admin.disputes.providerWonNeedsDelivery":
    "The order is not awaiting completion. The provider must deliver first before escrow can be released.",
  "admin.disputes.refundedOrderHint":
    "This order has already been refunded. Close the dispute as cancelled or record a manual adjustment.",
  "admin.disputes.notRefundableHint":
    "No real Stripe test payment is attached to this order. Refund it manually before closing the dispute.",
  "admin.disputes.cancelled": "Cancelled — keep the order as is",
  "admin.disputes.confirmResolve": "Confirm resolution",
  "admin.disputes.reviewing": "Dispute marked as in review.",
  "admin.disputes.actionError": "The dispute could not be updated.",
  "admin.disputes.resolved": "Dispute resolved.",
  "admin.disputes.refundCreated": "Dispute resolved and refund {id} created.",
  "admin.disputes.resolvedWithWarning":
    "Dispute resolved, but the Stripe refund needs attention: {warning}",
  "admin.disputes.tab.all": "All",
  "admin.disputes.tab.open": "Open",
  "admin.disputes.tab.in_review": "In review",
  "admin.disputes.tab.resolved": "Resolved",
  "admin.verification.type.badge": "Badge",
  "admin.docs.eyebrow": "Super admin",
  "admin.docs.title": "Admin operations",
  "admin.docs.summary":
    "Every decision this dashboard puts in your hands, written as a runbook: what to open, what to check, and what changes when you press the button.",
  "admin.docs.scope": "Dashboard actions",
  "admin.docs.group.start": "Start here",
  "admin.docs.group.people": "People",
  "admin.docs.group.marketplace": "Marketplace",
  "admin.docs.group.money": "Money",

  "admin.docs.overview.title": "Start with the overview",
  "admin.docs.overview.summary":
    "The landing page shows what needs a decision before you open any other tab.",
  "admin.docs.overview.s1Title": "Work the approval queue.",
  "admin.docs.overview.s1Text":
    "Pending service approvals and verification requests are listed in the action panel. Select one to jump straight to that queue.",
  "admin.docs.overview.s2Title": "Read the four headline numbers.",
  "admin.docs.overview.s2Text":
    "Services, orders, users and platform finance show live totals. Each card opens the section behind it.",
  "admin.docs.overview.s3Title": "Leave the queue at zero.",
  "admin.docs.overview.s3Text":
    "When the panel reads All clear, nothing is waiting on an admin decision. Withdrawals and disputes sit in the last sidebar group.",
  "admin.docs.overview.note":
    "The bell in the top bar collects the same approval links, so you can start from a notification instead.",

  "admin.docs.users.title": "Find and verify an account",
  "admin.docs.users.summary":
    "Search the registry, narrow by verification state, and confirm the person behind the account.",
  "admin.docs.users.s1Title": "Search before you act.",
  "admin.docs.users.s1Text":
    "Enter a name or email in Search users, then narrow the list with All Users, Unverified or Verified.",
  "admin.docs.users.s2Title": "Read the whole row.",
  "admin.docs.users.s2Text":
    "Identity, provider type, contact details, join date and verification state sit in one row. Provider accounts are labelled Freelancer, Company or School; View opens the full user record and repeats the provider type.",
  "admin.docs.users.s3Title": "Verify the account.",
  "admin.docs.users.s3Text":
    "Select Verify on an unverified row. The check is applied immediately, so confirm you picked the right person.",
  "admin.docs.users.s4Title": "Create an admin account.",
  "admin.docs.users.s4Text":
    "Super admins can open Create New Admin, enter the name, email, optional phone and a strong password. The new admin receives a verification email; regular admins cannot create admin accounts.",
  "admin.docs.users.note":
    "This marks the account as verified. Provider documents are reviewed separately under Verification Requests.",

  "admin.docs.providers.title": "Create a service provider",
  "admin.docs.providers.summary":
    "Set up the organisation and its first login, then hand the credentials over.",
  "admin.docs.providers.s1Title": "Open the form.",
  "admin.docs.providers.s1Text":
    "In the sidebar, open Service Providers, then New Service Provider.",
  "admin.docs.providers.s2Title": "Describe the organisation.",
  "admin.docs.providers.s2Text":
    "Add the organisation name, a short tagline and the full description that will appear on the public profile.",
  "admin.docs.providers.s3Title": "Add the first login.",
  "admin.docs.providers.s3Text":
    "Enter the contact email, phone number and a password for the provider's first sign-in.",
  "admin.docs.providers.s4Title": "Save and hand over.",
  "admin.docs.providers.s4Text":
    "Select Save Profile. The new account can sign in to the provider dashboard with those credentials.",
  "admin.docs.providers.note":
    "The form opens empty. The Service Providers list lets you search, filter by verification state, open the public profile or delete a provider. Opening a provider profile while signed in as an admin or super admin shows the provider's private email address and phone number; visitors and clients never see them.",

  "admin.docs.verification.title": "Review verification requests",
  "admin.docs.verification.summary":
    "Check the documents behind identity, category and badge requests, then record a decision.",
  "admin.docs.verification.s1Title": "Filter the queue.",
  "admin.docs.verification.s1Text":
    "Open Verification Requests and use the status tabs — Pending opens first — to move between Pending, Approved, Admin requested changes and Rejected. Choose a verification type (identity, category or legacy badge) to narrow the list.",
  "admin.docs.verification.s2Title": "Open every attachment.",
  "admin.docs.verification.s2Text":
    "The Request column names the account that submitted the request; View profile opens the provider's public page. Select an attachment to download it, then approve only what you can see and match to the provider.",
  "admin.docs.verification.s3Title": "Decide or ask for changes.",
  "admin.docs.verification.s3Text":
    "Approve accepts the request. Reject requires a reason. Leave a note sets Admin requested changes so the provider can resubmit. A category request can only be approved after the provider's identity verification is approved; the Approve button stays disabled and explains this until then. Every decision sends the submitter an in-app notification and an email with the status and your note.",
  "admin.docs.verification.note":
    "Write notes for the provider to read: the decision and the note appear in their Verification Centre and in the email and in-app notification they receive.",

  "admin.docs.services.title": "Approve or reject a service",
  "admin.docs.services.summary":
    "Every provider listing passes through this queue before it can appear to clients. The admin profile also shows review metrics and dispute history.",
  "admin.docs.services.s1Title": "Find the listing.",
  "admin.docs.services.s1Text":
    "Filter Service by Pending, or search by title when the queue is long.",
  "admin.docs.services.s2Title": "Audit before deciding.",
  "admin.docs.services.s2Text":
    "Select View to open the admin profile with provider, pricing, description and media. The provider name opens the public provider profile in a new tab. Approve, reject, pause, resume and restore from the review panel on that page, or from the list actions.",
  "admin.docs.services.s3Title": "Approve it.",
  "admin.docs.services.s3Text":
    "Select Approve, then Confirm Approval. The listing becomes live for clients only when it has a cover image and a clear, non-placeholder title and description; otherwise approval is refused and the dialog names what the provider must fix.",
  "admin.docs.services.s4Title": "Or reject it with a reason.",
  "admin.docs.services.s4Text":
    "Select Reject and write what the provider must fix. The reason stays in History for the next review.",
  "admin.docs.services.s5Title": "Pause, resume or restore.",
  "admin.docs.services.s5Text":
    "Pause hides an approved listing from clients without deleting it; Resume puts it back live. Archived services can be restored from the same action menu.",
  "admin.docs.services.s6Title": "Read the review signals before deciding.",
  "admin.docs.services.s6Text":
    "Review metrics & dispute history shows this service's cumulative reviews with a 30 days / 90 days / 12 months / All time selector, the provider's reviews by category with the current category marked, total reviews across all categories, approved services, total disputes and the newest dispute records. Pending services do not show a review count in Service metrics; a pending listing with no reviews shows an empty review timeline instead of 0 reviews.",
  "admin.docs.services.note":
    "Drafts are not in the approval queue; only submitted listings wait for a decision.",

  "admin.docs.orders.title": "Inspect an order",
  "admin.docs.orders.summary":
    "Use the order table to see what was bought, by whom, and which journey it belongs to.",
  "admin.docs.orders.s1Title": "Sort the table.",
  "admin.docs.orders.s1Text":
    "Select a column heading to sort. The row shows service, buyer, provider, amount, status and, while work is still open, the order deadline.",
  "admin.docs.orders.s2Title": "Open the context.",
  "admin.docs.orders.s2Text":
    "Use the row menu to open View Service or View Timeline in a new tab.",
  "admin.docs.orders.s3Title": "Move money elsewhere.",
  "admin.docs.orders.s3Text":
    "Refunds and escrow decisions live in Disputes. Provider payouts are handled in Withdrawals.",
  "admin.docs.orders.s4Title": "Filter the queue.",
  "admin.docs.orders.s4Text": "Narrow the table by status, order type or Only disputed, or open View order record from a dispute card to load just that order. Timelines show View Timeline next to View Service; one-time orders only open the service.",
  "admin.docs.events.title": "Publish a platform event",
  "admin.docs.events.summary":
    "Events are free, recorded sessions that appear to both clients and providers.",
  "admin.docs.events.s1Title": "Create the session.",
  "admin.docs.events.s1Text":
    "Select Create event and give it a title of up to 80 characters and a description of at least 100.",
  "admin.docs.events.s2Title": "Set the schedule.",
  "admin.docs.events.s2Text":
    "Choose the date, start and end time, IANA timezone and registration deadline. Start and end must fall on the same day with the end time after the start time, so a session can never cross midnight. The deadline must fall on or before the event date and registration closes at 23:59 in the event timezone.",
  "admin.docs.events.s3Title": "Add the room.",
  "admin.docs.events.s3Text":
    "Paste the session link, set the participant cap (1-500) and optionally upload an event image (JPG, PNG or WebP, max 5 MB) and attendee notes. Optional fields may stay empty and do not block publishing.",
  "admin.docs.events.s4Title": "Publish and manage.",
  "admin.docs.events.s4Text":
    "The list is paginated and can be searched by title or description; status tabs show server totals. Open View to see registrations, moderate comments or confirm a status change.",
  "admin.docs.events.s5Title": "Publish the recording.",
  "admin.docs.events.s5Text":
    "Editing an event and adding or changing the recording URL publishes it and emails confirmed registrants. Changing the schedule or join link emails registrants the updated details; cancelling emails them that the session was cancelled. Reminders are sent 24 hours and 1 hour before the start.",
  "admin.docs.events.note":
    "Status changes (complete, cancel, archive, reactivate) ask for confirmation first. Admins can view registrations, cancel a seat and export CSV from View. Registration stops once 500 attendees join, even on older events with a higher stored cap. Pricing is fixed at FREE — €0.00.",

  "admin.docs.disputes.title": "Resolve a dispute",
  "admin.docs.disputes.summary":
    "A dispute freezes the order's escrow until you record a decision and the reasoning behind it.",
  "admin.docs.disputes.s1Title": "Read the claim.",
  "admin.docs.disputes.s1Text": "Open Disputes and review the claim: localised reason, client description and attachments, provider response and attachments, full case history, order amount, card vs credit payment split, provider cancellation history and the response deadline. Use View order record to open the filtered order list.",
  "admin.docs.disputes.s2Title": "Mark it in review.",
  "admin.docs.disputes.s2Text":
    "Select Mark in review once you start investigating, so the team can see the claim is being handled.",
  "admin.docs.disputes.s3Title": "Choose the outcome.",
  "admin.docs.disputes.s3Text": "Buyer wins refunds the remaining paid amount (card first, then account credit) and closes the order, including credit-funded orders. Provider wins releases escrow and needs an order awaiting completion. Partial refund refunds the amount you enter and releases the remaining escrow as a reduced payout. Cancelled dismisses the dispute and leaves the order unchanged, so an awaiting-completion order can still auto-release after its review window.",
  "admin.docs.disputes.s4Title": "Record why.",
  "admin.docs.disputes.s4Text": "Add an internal note and confirm. Buyer wins is available whenever money remains refundable, including account-credit payments; partial refund needs an awaiting-completion order and an amount below the remaining paid total; provider wins needs an awaiting-completion order. If a provider-won escrow release fails, the dispute returns to review without exposing internal error text to either party.",
  "admin.docs.disputes.note": "A refund or release cannot be undone from this screen; check the warning and the outcome explanation in the dialog before confirming. Refunds go to the card where possible and fall back to account credit only when the card refund cannot complete.",
  "admin.docs.withdrawals.title": "Pay out a provider",
  "admin.docs.withdrawals.summary":
    "Payout requests are approved first and marked paid second, with the transfer reference recorded.",
  "admin.docs.withdrawals.s1Title": "Filter the requests.",
  "admin.docs.withdrawals.s1Text":
    "Open Withdrawals and filter Requested to see what is waiting.",
  "admin.docs.withdrawals.s2Title": "Approve first.",
  "admin.docs.withdrawals.s2Text":
    "Select Approve and add an optional note. The request moves to Processing.",
  "admin.docs.withdrawals.s3Title": "Mark it paid.",
  "admin.docs.withdrawals.s3Text":
    "Select Mark paid, enter the Stripe test payout reference and confirm.",
  "admin.docs.withdrawals.s4Title": "Reject with a reason.",
  "admin.docs.withdrawals.s4Text":
    "If a request cannot be paid, select Reject and explain why so the provider knows what to change.",
  "admin.docs.withdrawals.note":
    "Approving does not move money. Mark paid is the step that records the payout.",

  "admin.docs.changelog.title": "Read the release ledger",
  "admin.docs.changelog.summary":
    "The Changelog page records every platform release in plain language, with links to affected pages, roles and code.",
  "admin.docs.changelog.s1Title": "Open Changelog.",
  "admin.docs.changelog.s1Text":
    "Select Changelog in the sidebar. Releases are listed newest first with a date, type, short summary and the concrete changes in each one. Use the type filters to show All changes, New feature, Fix, Improvement or Maintenance entries.",
  "admin.docs.changelog.s2Title": "Follow the change to its pages.",
  "admin.docs.changelog.s2Text":
    "Where it lives links to the dashboard or public pages affected by the release; route patterns with parameters open from a specific record. Who it affects names the roles involved, and the footer links the authors, the GitHub commit and the source files.",
  "admin.docs.changelog.s3Title": "Check the live release.",
  "admin.docs.changelog.s3Text":
    "The card at the top shows the commit and deploy time currently running when the server provides them, with links to the matching GitHub commit and repository. If the environment has no deployment metadata, the card says so.",
  "admin.docs.changelog.note":
    "The page is visible to admins and super admins only. Each push to main must add a release entry to the changelog before staging or production deploys; the CI gate blocks the deployment when the entry is missing.",

  "admin.changelog.eyebrow": "Release ledger",
  "admin.changelog.title": "Every platform change, in plain language",
  "admin.changelog.summary":
    "What was shipped, who it affects and where to find it. Every release that reaches main is added here before it deploys.",
  "admin.changelog.releaseCount": "{count} releases",
  "admin.changelog.liveRelease": "Live release",
  "admin.changelog.deployedAt": "Deployed {date}",
  "admin.changelog.deploymentUnknown":
    "Deployment details are not available in this environment.",
  "admin.changelog.repoLink": "Open repository",
  "admin.changelog.externalHint": "opens in a new tab",
  "admin.changelog.loading": "Loading platform changes…",
  "admin.changelog.errorTitle": "Changes could not be loaded",
  "admin.changelog.errorBody":
    "The changelog is unavailable right now. Check your connection and try again.",
  "admin.changelog.emptyTitle": "No changes recorded yet",
  "admin.changelog.emptyBody":
    "New platform releases will appear here after they are documented and deployed.",
  "admin.changelog.emptyFilteredTitle": "No changes match this filter",
  "admin.changelog.emptyFilteredBody":
    "Choose another change type to see more releases.",
  "admin.changelog.showAll": "Show all releases",
  "admin.changelog.all": "All changes",
  "admin.changelog.filterLabel": "Filter by change type",
  "admin.changelog.resultCount": "{shown} of {total} releases shown",
  "admin.changelog.highlights": "What changed",
  "admin.changelog.where": "Where it lives",
  "admin.changelog.actors": "Who it affects",
  "admin.changelog.shippedBy": "Shipped by",
  "admin.changelog.sources": "Code and sources",
  "admin.changelog.commit": "Commit {sha}",
  "admin.changelog.latest": "Latest release",
  "admin.changelog.type.feature": "New feature",
  "admin.changelog.type.fix": "Fix",
  "admin.changelog.type.improvement": "Improvement",
  "admin.changelog.type.maintenance": "Maintenance",
  "admin.changelog.actor.admin": "Admins",
  "admin.changelog.actor.super_admin": "Super admins",
  "admin.changelog.actor.client": "Clients",
  "admin.changelog.actor.service_provider": "Service providers",
  "admin.changelog.actor.service_provider_root": "Provider owners",
  "admin.changelog.actor.service_provider_rep": "Provider team",
  "admin.changelog.actor.guest": "Visitors",

  // Events unification and lifecycle
  "admin.events.validation.endTime": "End time must be after the start time and cannot cross midnight.",
  "admin.events.validation.datePast": "Choose today or a future date for a new event.",
  "admin.events.statusConfirmTitle": "{action}?",
  "admin.events.statusConfirmAction": "Confirm",
  "admin.events.statusConfirmCancelBody": "Cancel {title}? It disappears from public listings and confirmed registrants are notified by email.",
  "admin.events.statusConfirmArchiveBody": "Archive {title}? It becomes read-only.",
  "admin.events.statusConfirmCompleteBody": "Mark {title} as completed? Registration closes and you can publish the recording afterwards.",
  "admin.events.statusConfirmActivateBody": "Reactivate {title}? It becomes active and visible publicly if it is upcoming.",
  "admin.events.stats.completedSessions": "Completed sessions",
  "admin.events.searchLabel": "Search events",
  "admin.events.searchPlaceholder": "Search by title or description",
  "admin.events.recordingAvailableBadge": "Recording available",
  "admin.events.recordingPendingBadge": "Recording pending",
  "admin.events.recordingMissing": "This completed event has no recording URL yet. Add it from Edit.",
  "admin.events.openRecording": "Open recording",
  "admin.events.viewPublicPage": "View public page",
  "admin.events.fields.endTime": "End time",
  "admin.events.registrations.title": "Registrations",
  "admin.events.registrations.exportCsv": "Export CSV",
  "admin.events.registrations.searchLabel": "Search registrations",
  "admin.events.registrations.searchPlaceholder": "Search name, email or profession",
  "admin.events.registrations.statusAll": "All",
  "admin.events.registrations.statusConfirmed": "Confirmed",
  "admin.events.registrations.statusCancelled": "Cancelled",
  "admin.events.registrations.loading": "Loading registrations…",
  "admin.events.registrations.empty": "No registrations yet.",
  "admin.events.registrations.colName": "Name",
  "admin.events.registrations.colEmail": "Email",
  "admin.events.registrations.colProfession": "Profession",
  "admin.events.registrations.colRegistered": "Registered",
  "admin.events.registrations.colStatus": "Status",
  "admin.events.registrations.colAction": "Action",
  "admin.events.registrations.cancelRegistration": "Cancel registration",
  "admin.events.registrations.confirmCancel": "Confirm cancel",
  "admin.events.registrations.cancelling": "Cancelling…",
  "admin.events.registrations.keep": "Keep",
  "admin.events.registrations.cancelledNotice": "Registration cancelled and the seat is free again.",
  "admin.events.registrations.exported": "Registrations exported as CSV.",
  "admin.profile.title": "Profile",
  "admin.profile.description": "Your admin account details and profile photo.",
  "admin.profile.avatarAltNamed": "{name} profile photo",
  "admin.profile.photoHint": "JPEG, PNG or WebP, up to 5 MB.",
  "admin.profile.roleLabel": "Role",
  "admin.profile.accountStatus": "Account status",
  "admin.profile.identityVerifiedBadge": "Identity verified",
  "admin.profile.memberSince": "Member since",
  "admin.profile.notProvided": "Not provided",
  "admin.profile.managedNote": "Name, email and date of birth are managed on your account record.",
  "admin.profile.loading": "Loading your profile…",
  "admin.profile.loadErrorTitle": "Profile unavailable",
  "admin.profile.loadError": "Could not load your profile.",
  "admin.profile.noDataTitle": "No profile data",
  "admin.profile.noDataBody": "We could not find your admin profile. Refresh the page or sign in again.",
  "admin.docs.profile.title": "Review your admin profile",
  "admin.docs.profile.summary": "Your profile shows the admin account details and photo used across the dashboard.",
  "admin.docs.profile.s1Title": "Change your profile photo.",
  "admin.docs.profile.s1Text": "Open Profile and select Change profile photo. Choose a JPEG, PNG or WebP image up to 5 MB; the new photo updates in the dashboard header immediately.",
  "admin.docs.profile.s2Title": "Check your account details.",
  "admin.docs.profile.s2Text": "First name, last name, email address, date of birth, role and member-since date are shown read-only. Account status and identity verification are shown as text badges, never colour alone.",
  "admin.docs.profile.s3Title": "Know where to change account details.",
  "admin.docs.profile.s3Text": "Name, email and date of birth are managed on your account record; this page has no self-service editor. Use Report a Problem if something is wrong.",
  "admin.docs.profile.note": "Regular admins and super admins see the same profile page. The photo upload works for both roles.",
  "admin.disputes.tab.cancelled": "Cancelled",
  "admin.disputes.reopenedBadge": "Reopened",
  "admin.disputes.context.order": "Order",
  "admin.disputes.context.openOrder": "View order record",
  "admin.disputes.context.service": "Service",
  "admin.disputes.context.orderAmount": "Order amount: {amount}",
  "admin.disputes.context.parties": "Parties",
  "admin.disputes.context.providerLine": "Provider: {provider}",
  "admin.disputes.context.providerUnknown": "Provider",
  "admin.disputes.context.payment": "Payment & refunds",
  "admin.disputes.context.paid": "Paid: {amount}",
  "admin.disputes.context.cardPart": "Card: {amount}",
  "admin.disputes.context.creditPart": "Credit: {amount}",
  "admin.disputes.context.remaining": "Still refundable: {amount}",
  "admin.disputes.context.providerCancellations": "Provider cancellations: {cancelled} of {total} orders",
  "admin.disputes.context.responseDeadline": "Provider response deadline: {date}",
  "admin.disputes.partialAmountRequired": "Enter a refund amount greater than zero.",
  "admin.disputes.partialAmountRange": "A partial refund must be less than the remaining paid amount ({amount}).",
  "admin.disputes.resolvedCreditFallback": "Dispute resolved, but the card refund could not be completed; the client received account credit instead.",
  "admin.disputes.partialRefund": "Partial refund — refund part and release the rest",
  "admin.disputes.partialAmountLabel": "Refund amount (EUR)",
  "admin.disputes.partialAmountHint": "Must be less than the remaining paid amount ({amount}).",
  "admin.disputes.buyerWonHint": "Refunds the remaining paid amount to the client (card first, then account credit) and closes the order.",
  "admin.disputes.providerWonHint": "Releases the order's escrow to the provider and completes the order.",
  "admin.disputes.partialRefundHint": "Refunds the amount you enter, then releases the remaining escrow to the provider as a reduced payout and completes the order.",
  "admin.disputes.cancelledHint": "Dismisses the dispute and leaves the order unchanged. If the order is awaiting completion, the existing review window and automatic escrow release still apply.",
  "admin.disputes.autoReleaseNote": "If dismissed, this order's review window still ends at {date} and escrow can release automatically after that.",
  "admin.disputes.refundedAmount": "Refunded amount: {amount}",
};

export default messages;
