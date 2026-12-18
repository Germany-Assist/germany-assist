const messages = {
  // Portal shell
  "provider.portal.title": "Provider portal",
  "provider.portal.navAria": "Provider portal navigation",
  "provider.portal.closeNav": "Close navigation menu",
  "provider.portal.openNav": "Open navigation menu",
  "provider.portal.expandSidebar": "Expand sidebar",
  "provider.portal.collapseSidebar": "Collapse sidebar",
  "provider.portal.mainSite": "Home",
  "provider.portal.verificationAction": "Verification action needed",

  "provider.role.serviceProvider": "Service provider",
  "provider.role.admin": "Admin",
  "provider.role.superAdmin": "Super admin",
  "provider.role.client": "Client",
  "provider.role.user": "User",

  "provider.nav.overview": "Overview",
  "provider.nav.work": "Work",
  "provider.nav.account": "Account",
  "provider.nav.help": "Help",
  "provider.nav.notifications": "Notifications",
  "provider.nav.disputes": "Disputes",
  "provider.nav.eventLibrary": "Event library",
  "provider.nav.profile": "Profile",
  "provider.nav.verificationCentre": "Verification centre",
  "provider.nav.settings": "Settings",
  "provider.nav.guide": "Provider operations",
  "provider.nav.reportProblem": "Report a problem",

  "provider.topbar.orderDetails": "Order details",
  "provider.topbar.editService": "Edit service",
  "provider.topbar.newService": "New service",
  "provider.topbar.backToMain": "Home",
  "provider.topbar.openNotifications": "Open notifications",
  "provider.topbar.openMessages": "Open messages",
  "provider.topbar.helpGuide": "Help & Guide",
  "provider.topbar.openHelpGuide": "Open help and guide",
  "provider.topbar.openProfile": "Open your profile",

  // Shared
  "provider.common.refresh": "Refresh",
  "provider.common.share": "Share",
  "provider.common.open": "Open",
  "provider.common.send": "Send",
  "provider.common.view": "View",
  "provider.common.edit": "Edit",
  "provider.common.details": "Details",
  "provider.common.chat": "Chat",
  "provider.common.all": "All",
  "provider.common.unread": "Unread",
  "provider.common.saving": "Saving…",
  "provider.common.copied": "Copied",
  "provider.common.copy": "Copy",
  "provider.common.service": "Service",
  "provider.common.serviceOrder": "Service order",
  "provider.common.name": "Name",
  "provider.common.phone": "Phone",
  "provider.common.notProvided": "Not provided",
  "provider.common.bank": "Bank",
  "provider.common.theClient": "the client",
  "provider.common.free": "Free",
  "provider.common.done": "Done",
  "provider.common.previous": "Previous",
  "provider.common.next": "Next",
  "provider.common.pageOf": "Page {page} of {pages}",

  "provider.table.service": "Service",
  "provider.table.client": "Client",
  "provider.table.order": "Order",
  "provider.table.placed": "Placed",
  "provider.table.amount": "Amount",
  "provider.table.status": "Status",
  "provider.table.action": "Action",
  "provider.table.type": "Type",
  "provider.table.price": "Price",
  "provider.table.rating": "Rating",
  "provider.table.date": "Date",

  // Static status labels
  "provider.status.active": "Active",
  "provider.status.pending": "Pending",
  "provider.status.pendingAcceptance": "Pending acceptance",
  "provider.status.delivered": "Delivered",
  "provider.status.awaitingReview": "Delivered — awaiting review",
  "provider.status.completed": "Completed",
  "provider.status.cancelled": "Cancelled",
  "provider.status.refunded": "Refunded",
  "provider.status.draft": "Draft",
  "provider.status.online": "Online",
  "provider.status.offline": "Offline",
  "provider.status.underReview": "Under review",
  "provider.status.approved": "Approved",
  "provider.status.rejected": "Rejected",
  "provider.status.archived": "Archived",
  "provider.status.open": "Open",
  "provider.status.inReview": "In review",
  "provider.status.resolved": "Resolved",
  "provider.status.unknown": "Unknown",
  "provider.status.notSubmitted": "Not submitted",
  "provider.status.requested": "Requested",
  "provider.status.processing": "Processing",
  "provider.status.paid": "Paid",
  "provider.status.failed": "Failed",

  "provider.type.timeline": "Course / timeline",
  "provider.type.oneTime": "One-time service",
  "provider.type.course": "Course",
  "provider.type.oneTimeShort": "One-time",

  "provider.time.justNow": "just now",
  "provider.time.minutesAgo": "{count}m ago",
  "provider.time.hoursAgo": "{count}h ago",
  "provider.time.daysAgo": "{count}d ago",

  "provider.ui.closeDialog": "Close dialog",
  "provider.ui.genericError": "Something went wrong",

  // Dashboard
  "provider.dashboard.welcome": "Welcome back, {name}",
  "provider.dashboard.welcomeAnonymous": "Welcome back",
  "provider.dashboard.loading": "Loading your dashboard…",
  "provider.dashboard.subtitleFinance": "Here is a live snapshot of your earnings, orders and listings.",
  "provider.dashboard.subtitleOperations": "Here is a live snapshot of your orders, listings and client activity.",
  "provider.dashboard.addService": "Add service",
  "provider.stat.pendingEarnings": "Pending earnings",
  "provider.stat.inEscrowUntilDelivery": "Protected until delivery",
  "provider.stat.thisMonth": "This month",
  "provider.stat.releasedToWallet": "Released to your available balance",
  "provider.stat.inProgress": "{count} in progress",
  "provider.dashboard.actionNeeded": "Action needed",
  "provider.dashboard.actionNeededHint": "Orders that need your attention first",
  "provider.dashboard.actionNeededCount": "Orders needing attention: {count}",
  "provider.dashboard.actionNeededTip":
    "Shows orders waiting for your acceptance, active orders you still need to deliver, and orders with an open dispute.",
  "provider.dashboard.actionNeededTipAria":
    "What appears in Action needed",
  "provider.dashboard.allOrders": "All orders",
  "provider.dashboard.servicesPanelTitle": "Your services",
  "provider.dashboard.servicesPanelHint":
    "Live listings, ratings and active clients",
  "provider.dashboard.activeClients": "{count} active clients",

  // Dashboard action queue and role-aware KPI copy
  "provider.dashboard.actionReasonDisputeUnderReview": "Dispute under review",
  "provider.dashboard.activeOrdersHint": "Orders you still need to deliver",
  "provider.dashboard.activeCount": "{count} active",
  "provider.dashboard.allServices": "All services",
  "provider.dashboard.viewAllServices": "View all {count} services",
  "provider.dashboard.noServices": "No services yet",
  "provider.dashboard.noServicesText":
    "Create your first listing to start receiving clients.",
  "provider.dashboard.ratingAria": "Rating {rating} · reviews: {count}",
  "provider.dashboard.noPendingOrders":
    "No pending or active orders right now. New orders will appear here.",
  "provider.dashboard.yourListings": "Your listings",
  "provider.dashboard.yourListingsHint": "Live and pending services",
  "provider.dashboard.eventsHint":
    "Free live sessions from Germany Assist and your own events",

  // Dashboard next event
  "provider.dashboard.eventNext": "Next event",
  "provider.dashboard.noUpcomingEvents": "No upcoming events",
  "provider.dashboard.browse": "Browse",
  "provider.stat.activeEvents": "Active events",
  "provider.stat.totalRegistrations": "Total registrations",
  "provider.dashboard.disputesUnderReview":
    "Open disputes under review: {count}",
  "provider.dashboard.noOpenDisputes": "No open disputes",
  "provider.dashboard.quickActions": "Quick actions",
  "provider.dashboard.quickActionsHint":
    "Everything you need to grow your practice",
  "provider.quick.addServiceTitle": "Add a service",
  "provider.quick.addServiceText":
    "Create a new listing and request publish.",
  "provider.quick.browseEventsTitle": "Browse events",
  "provider.quick.browseEventsText":
    "Free, recorded sessions from the platform team.",
  "provider.quick.withdrawText": "Move your available balance to your bank.",

  // Messages
  "provider.messages.subtitle":
    "Order and service-linked conversations with your clients, with the service details always in view.",
  "provider.messages.missingConversation":
    "No conversation with {email} exists yet. A thread appears here after the client orders a service or starts a chat.",
  "provider.messages.conversations": "Conversations",
  "provider.messages.total": "{count} total",
  "provider.messages.unreadSuffix": " · {count} unread",
  "provider.messages.searchPlaceholder": "Search conversations…",
  "provider.messages.loading": "Loading conversations…",
  "provider.messages.emptyTitle": "No conversations",
  "provider.messages.emptyText":
    "When a client orders a service or starts a chat, the conversation appears here.",
  "provider.messages.noMessages": "No messages yet",
  "provider.messages.selectTitle": "Select a conversation",
  "provider.messages.selectText":
    "Choose a conversation on the left to read the full thread and reply.",
  "provider.messages.conversation": "Conversation",
  "provider.messages.loadingThread": "Loading messages…",
  "provider.messages.emptyThread":
    "No messages yet. Say hello to set expectations early.",
  "provider.messages.sent": "Sent",
  "provider.messages.seen": "Seen",
  "provider.messages.placeholder": "Write a message…",
  "provider.messages.orderLinked": "Order linked",
  "provider.messages.generalEnquiry": "General enquiry",
  "provider.messages.serviceEnquiry": "Service enquiry",
  "provider.messages.service": "Service",
  "provider.messages.serviceProvider": "Provider: {name}",
  "provider.messages.purchaseRequiredTitle": "Purchase required for order chat",
  "provider.messages.purchaseRequired":
    "This is a pre-sale question about this service. Order or enrol to open the order thread with the payment and delivery context.",
  "provider.messages.openOrderThread": "Open order thread",
  "provider.messages.orderMissingTitle": "No order linked",
  "provider.messages.orderMissing":
    "This thread started before an order was placed. Open an order and start the conversation from there so the service details stay attached.",
  "provider.messages.viewOrder": "View order",
  "provider.messages.attachment": "Attachment",
  "provider.messages.attachmentPreviewOne": "Attachment",
  "provider.messages.attachmentPreviewMany": "{count} attachments",
  "provider.messages.attach": "Attach file",
  "provider.messages.attachHint":
    "Attach up to {count} files, 5 MB each. PDF, JPG, PNG and WebP files are supported.",
  "provider.messages.removeAttachment": "Remove {name}",
  "provider.messages.tooManyFiles": "You can attach up to {count} files.",
  "provider.messages.fileTooLarge": "{name} is larger than 5 MB.",

  // Notifications
  "provider.notifications.subtitle":
    "Order, dispute, payment and verification updates for your team.",
  "provider.notifications.teamScope":
    "Read state and notification settings apply to your whole team.",
  "provider.notifications.markAll": "Mark all as read",
  "provider.notifications.allRead": "All notifications marked as read.",
  "provider.notifications.feed": "Notification feed",
  "provider.notifications.loading": "Loading notifications…",
  "provider.notifications.emptyText":
    "New order, dispute, payment and verification updates will appear here.",
  "provider.notifications.open": "Open",
  "provider.notifications.openOrder": "Open order",
  "provider.notifications.openService": "Open service",
  "provider.notifications.openDispute": "Open dispute",
  "provider.notifications.openMessage": "Open message",
  "provider.notifications.openFinance": "Open finance",
  "provider.notifications.openVerification": "Open verification",
  "provider.notifications.markRead": "Mark as read",
  "provider.notifications.markUnread": "Mark as unread",
  "provider.notifications.unreadCount": "{count} unread",
  "provider.notifications.preferences": "Preferences",
  "provider.notifications.preferencesHint": "Choose which alert types are on or off for your team.",
  "provider.notifications.filter": "Filters",
  "provider.notifications.categoryLabel": "Category",
  "provider.notifications.periodLabel": "Time period",
  "provider.notifications.allTime": "All time",
  "provider.notifications.today": "Today",
  "provider.notifications.yesterday": "Yesterday",
  "provider.notifications.earlier": "Earlier",
  "provider.notifications.clearFilters": "Clear filters",
  "provider.notifications.activeFilters": "Active filters",
  "provider.notifications.details": "Details",
  "provider.notifications.hideDetails": "Hide details",
  "provider.notifications.emptyFiltered": "No notifications match these filters",
  "provider.notifications.emptyFilteredText":
    "Try a different status, category or time period.",
  "provider.notifications.emptyTitle": "You're all caught up",
  "provider.notifications.filteredCount": "{count} shown",
  "provider.pref.title": "Notification preferences",
  "provider.pref.subtitle": "Choose which alert types are on or off.",
  "provider.pref.subtitleShort": "Choose which alert types are on or off",
  "provider.pref.toggle": "Toggle {label}",
  "provider.pref.behaviour":
    "Turning a type off stops new notifications and emails of that type. Existing alerts stay in your feed.",
  "provider.pref.enabledSummary": "{enabled} of {total} alert types on",
  "provider.pref.footer":
    "Changes are saved automatically for your whole provider account.",
  "provider.pref.scope":
    "These settings apply to everyone on your provider account.",
  "provider.pref.saving": "Saving…",
  "provider.pref.saved": "Saved",
  "provider.pref.saveError": "Could not save this setting.",
  "provider.pref.disputeAlerts": "Dispute alerts",
  "provider.pref.disputeAlertsHint":
    "When a dispute is opened or updated.",
  "provider.pref.orderUpdates": "Order updates",
  "provider.pref.orderUpdatesHint":
    "When an order is accepted, completed, cancelled or refunded.",
  "provider.pref.payoutNotifications": "Payout notifications",
  "provider.pref.payoutNotificationsHint":
    "When a withdrawal is approved, paid or rejected.",
  "provider.pref.verificationReminders": "Verification updates",
  "provider.pref.verificationRemindersHint":
    "When a verification is approved, declined or needs more information.",
  "provider.pref.clientMessages": "Client messages",
  "provider.pref.clientMessagesHint": "New messages from your clients.",
  "provider.pref.performanceReports": "Badge updates",
  "provider.pref.performanceReportsHint":
    "When your profile earns a quality badge.",

  // Orders
  "provider.orders.subtitle":
    "Track every order from placement through delivery and payment release.",
  "provider.orders.count": "{count} orders",
  "provider.orders.countOne": "1 order",
  "provider.orders.protectionNote":
    "Payment is protected until the client confirms delivery. If no dispute is raised, it is released after the 14-day review window.",
  "provider.orders.view.all": "All",
  "provider.orders.view.needsAction": "Needs action",
  "provider.orders.view.inProgress": "In progress",
  "provider.orders.view.completed": "Completed",
  "provider.orders.view.closed": "Closed",
  "provider.orders.searchPlaceholder": "Search client, service or order…",
  "provider.orders.searchAria": "Search orders",
  "provider.orders.typeLabel": "Service type",
  "provider.orders.typeAll": "All types",
  "provider.orders.statusChip": "Status: {status}",
  "provider.orders.disputeResolved": "Dispute resolved · {outcome}",
  "provider.orders.loading": "Loading orders…",
  "provider.orders.updating": "Updating orders…",
  "provider.orders.refreshing": "Refreshing…",
  "provider.orders.emptyTitle": "No orders in this view",
  "provider.orders.emptySearch":
    "No orders match that search. Try a different client, service or order number.",
  "provider.orders.emptyFiltered":
    "No orders match these filters. Clear a filter to see more.",
  "provider.orders.emptyText":
    "When a client places an order, it appears here with its payment-protection status.",
  "provider.orders.clearFilters": "Clear filters",
  "provider.orders.deliver": "Deliver",
  "provider.orders.deliverTitle": "Submit your delivery",
  "provider.orders.deliverSubtitle":
    "The client gets 14 days to approve. Payment is released automatically if no dispute is raised.",
  "provider.orders.deliverIntro":
    "You are about to mark {service} as delivered for {client}.",
  "provider.orders.noteLabel": "Delivery note (optional)",
  "provider.orders.noteHint":
    "The note is posted in the order conversation before the order is marked delivered.",
  "provider.orders.notePlaceholder":
    "What did you deliver? Add links or next steps for the client.",
  "provider.orders.confirmDelivery": "Confirm delivery",
  "provider.orders.submitted":
    "Delivery submitted. The client has 14 days to approve.",
  "provider.orders.submittedNoChat":
    "Delivery submitted. No conversation with this client existed, so the note was not sent.",

  // Order detail
  "provider.orderDetail.notFoundTitle": "Order not found",
  "provider.orderDetail.notFoundHeading": "We could not load this order",
  "provider.orderDetail.notFoundText":
    "Order #{orderId} was not found in your account. Check the order link or return to your orders.",
  "provider.orderDetail.backToOrders": "Back to orders",
  "provider.orderDetail.title": "Order #{orderId}",
  "provider.orderDetail.summary": "Order summary",
  "provider.orderDetail.orderType": "Order type",
  "provider.orderDetail.lastUpdated": "Last updated",
  "provider.orderDetail.clientHint":
    "Client contact details",
  "provider.orderDetail.messageClient": "Message client",
  "provider.orderDetail.deliverOrder": "Deliver order",
  "provider.orderDetail.escrowTitle": "Payment protection & delivery",
  "provider.orderDetail.escrowText": "Payment is protected until the client confirms delivery. If no dispute is raised, it is released after the 14-day review window.",
  "provider.orderDetail.deliveryStatus": "Delivery status: {status}",
  "provider.orderDetail.disputeTitle": "Dispute",
  "provider.orderDetail.reason": "Reason",
  "provider.orderDetail.resolution": "Resolution",
  "provider.orderDetail.noDispute": "No dispute is recorded for this order.",
  "provider.orderDetail.loading": "Loading order details…",

  // My services
  "provider.myServices.title": "My services",
  "provider.myServices.subtitle":
    "Your storefront on Germany Assist. Keep listings polished and up to date.",
  "provider.myServices.add": "Add service",
  "provider.myServices.totalListings": "Total listings",
  "provider.myServices.allStatuses": "All statuses",
  "provider.myServices.liveVisible": "Live & visible",
  "provider.myServices.beingChecked": "Being checked",
  "provider.myServices.drafts": "Drafts",
  "provider.myServices.notSubmitted": "Not submitted",
  "provider.myServices.manage": "Manage listings",
  "provider.myServices.shownOf": "{shown} shown of {total}",
  "provider.myServices.searchPlaceholder": "Search your services…",
  "provider.myServices.loading": "Loading your services…",
  "provider.myServices.emptyTitle": "No services in this view",
  "provider.myServices.emptyText":
    "Create your first listing to start receiving orders.",
  "provider.myServices.submit": "Submit",
  "provider.myServices.resume": "Resume",
  "provider.myServices.pause": "Pause",
  "provider.myServices.archive": "Archive",
  "provider.myServices.archiveAria": "Archive {title}",
  "provider.myServices.liveAgain": "Service is live again.",
  "provider.myServices.paused": "Service paused.",
  "provider.myServices.submitted": "Listing submitted for review.",
  "provider.myServices.archived":
    "Listing archived (paused and hidden from clients). Resume it from Offline.",
  "provider.myServices.archiveTitle": "Archive this listing?",
  "provider.myServices.archiveSubtitle":
    "Archiving hides the listing from clients and pauses new orders. You can restore it from the Offline tab.",
  "provider.myServices.archiveBody":
    "{title} will be paused. Existing orders and conversations are not affected.",
  "provider.myServices.archiveConfirm": "Archive listing",

  // Service console (single listing view)
  "provider.workspace.back": "Back to services",
  "provider.workspace.backToServices": "Back to my services",
  "provider.workspace.loading": "Loading this service…",
  "provider.workspace.loadError": "This service could not be loaded.",
  "provider.workspace.notFoundTitle": "Service not available",
  "provider.workspace.notFoundText":
    "It may have been archived, removed, or belong to another provider.",
  "provider.workspace.edit": "Edit service",
  "provider.workspace.submit": "Submit for review",
  "provider.workspace.share": "Share",
  "provider.workspace.viewPublic": "View public page",
  "provider.workspace.pause": "Pause listing",
  "provider.workspace.resume": "Resume listing",
  "provider.workspace.pausedToast": "Listing paused. It is hidden from clients.",
  "provider.workspace.resumedToast": "Listing is live again.",
  "provider.workspace.submittedToast": "Listing submitted for review.",
  "provider.workspace.pausedNotice":
    "This listing is paused and hidden from the catalogue. Existing participants keep their orders.",
  "provider.workspace.pendingNotice":
    "This listing is under review. Editing is locked until the review finishes.",
  "provider.workspace.rejectedNotice": "This listing was rejected: {reason}",
  "provider.workspace.rejectedFallback": "no reason was provided",
  "provider.workspace.draftNotice":
    "This listing is a draft. Finish it and submit it for review when it is ready.",
  "provider.workspace.descriptionEmpty": "No description yet.",
  "provider.workspace.viewsCount": "{count} views",
  "provider.workspace.metricEnrollments": "Enrollments",
  "provider.workspace.metricEnrollmentsHint": "{active} active · {completed} completed",
  "provider.workspace.metricActive": "Active now",
  "provider.workspace.metricActiveHint": "Paid and in progress",
  "provider.workspace.metricRevenue": "Revenue",
  "provider.workspace.metricRevenueHint": "Gross enrollment value",
  "provider.workspace.metricRating": "Rating",
  "provider.workspace.metricRatingHint": "Reviews: {count}",
  "provider.workspace.participantsCount": "{count} enrolled",
  "provider.workspace.participantsHint":
    "Everyone who joined this service. Message them or open their order.",
  "provider.workspace.searchPlaceholder": "Search name, email or order…",
  "provider.workspace.searchAria": "Search enrolled people",
  "provider.workspace.emptyTitle": "No one has enrolled yet",
  "provider.workspace.emptyText":
    "Share the service to bring the first participants in.",
  "provider.workspace.emptySearch": "No participants match this search.",
  "provider.workspace.clearSearch": "Clear search",
  "provider.workspace.emptyFilteredTitle": "No participants in this view",
  "provider.workspace.emptyFilteredText":
    "No one matches the selected status right now.",
  "provider.workspace.showAll": "Show all",
  "provider.workspace.person": "Person",
  "provider.workspace.option": "Option",
  "provider.workspace.enrolledOn": "Enrolled",
  "provider.workspace.amount": "Amount",
  "provider.workspace.status": "Status",
  "provider.workspace.actions": "Actions",
  "provider.workspace.message": "Message",
  "provider.workspace.messageAria": "Message {name}",
  "provider.workspace.openOrder": "Order",
  "provider.workspace.openOrderAria": "Open order {order}",
  "provider.workspace.offering": "Offerings",
  "provider.workspace.offeringHint": "Enrollment per option",
  "provider.workspace.noOptionsTitle": "No pricing options",
  "provider.workspace.noOptionsText":
    "Add a variant or timeline so clients can enroll.",
  "provider.workspace.noOption": "General",
  "provider.workspace.timelineDates": "{start} — {end}",
  "provider.workspace.enrolled": "{count} enrolled",
  "provider.workspace.enrolledOf": "{count} / {capacity} enrolled",
  "provider.workspace.capacityAria": "{enrolled} of {capacity} seats filled",
  "provider.workspace.openTimeline": "Open timeline",
  "provider.workspace.reviews": "Reviews",
  "provider.workspace.reviewsHint": "Total: {count}",
  "provider.workspace.noReviewsTitle": "No reviews yet",
  "provider.workspace.noReviewsText":
    "Reviews appear here after clients confirm delivery.",

  // Type-aware service workspace copy (service = bookings/clients, course = enrolments/students)
  "provider.workspace.service.metricBookings": "Bookings",
  "provider.workspace.service.metricBookingsHint": "{active} active · {completed} completed",
  "provider.workspace.service.metricRevenueHint": "Gross booking value",
  "provider.workspace.service.participantsCount": "{count} booked",
  "provider.workspace.service.participantsHint": "Everyone who booked this service. Message them or open their order.",
  "provider.workspace.service.searchAria": "Search clients",
  "provider.workspace.service.emptyTitle": "No bookings yet",
  "provider.workspace.service.emptyText": "Share the service to bring the first clients in.",
  "provider.workspace.service.offeringHint": "Bookings per option",
  "provider.workspace.service.tableHeader": "Booked",
  "provider.workspace.course.metricEnrollments": "Enrollments",
  "provider.workspace.course.metricEnrollmentsHint": "{active} active · {completed} completed",
  "provider.workspace.course.metricRevenueHint": "Gross enrollment value",
  "provider.workspace.course.participantsCount": "{count} enrolled",
  "provider.workspace.course.participantsHint": "Everyone who joined this service. Message them or open their order.",
  "provider.workspace.course.searchAria": "Search enrolled people",
  "provider.workspace.course.emptyTitle": "No one has enrolled yet",
  "provider.workspace.course.emptyText": "Share the service to bring the first participants in.",
  "provider.workspace.course.offeringHint": "Enrollment per option",
  "provider.workspace.course.tableHeader": "Enrolled",

  // Type-aware workspace copy additions
  "provider.workspace.service.emptySearch": "No bookings match this search.",
  "provider.workspace.service.emptyFilteredTitle": "No bookings in this view",
  "provider.workspace.service.emptyFilteredText": "No bookings match the selected status right now.",
  "provider.workspace.service.bookedOn": "Booked",
  "provider.workspace.service.enrolled": "{count} booked",
  "provider.workspace.service.enrolledOf": "{count} / {capacity} booked",
  "provider.workspace.service.filterAria": "Filter bookings",
  "provider.workspace.service.noOptionsText": "Add a variant or timeline so clients can book.",
  "provider.workspace.service.pausedNotice": "This listing is paused and hidden from the catalogue. Existing clients keep their orders.",
  "provider.workspace.course.bookedOn": "Enrolled",

  // Service editor
  "provider.serviceEditor.editSubtitle":
    "Update your listing. Saving keeps a live listing online; submitting for review takes it offline while the team checks it.",
  "provider.serviceEditor.newSubtitle":
    "Create a listing for your storefront. You can save it as a draft or submit it for review.",
  "provider.serviceEditor.back": "Back to services",
  "provider.serviceEditor.loading": "Loading your service…",
  "provider.serviceEditor.notFoundTitle": "Service not found",
  "provider.serviceEditor.notFoundText":
    "This listing does not exist or does not belong to your account.",
  "provider.serviceEditor.statusTitle": "This listing is {status}",
  "provider.serviceEditor.statusText":
    "Listings under review or archived cannot be edited. Archived listings are read-only.",

  // Finance
  "provider.finance.subtitle":
    "Manage your earnings, request withdrawals and track every transaction from one place.",
  "provider.finance.pendingEarningsTile": "Pending earnings (net)",
  "provider.finance.pendingNetHint": "Net after {percent}% Germany Assist fee · protected until completion",
  "provider.finance.disputedEarnings": "Disputed earnings",
  "provider.finance.disputedEarningsHint": "Orders with an open or in-review dispute",
  "provider.finance.totalEarnings": "Total earnings",
  "provider.finance.totalEarningsHint": "Released from completed orders, net of fees",
  "provider.finance.breakdownTitle": "Orders by state",
  "provider.finance.breakdownHint": "Order counts and amounts across every state. Earnings are shown net after the {percent}% Germany Assist commission.",
  "provider.finance.commissionBadge": "Commission {percent}%",
  "provider.finance.commissionRow": "Platform commission",
  "provider.finance.orderCount": "Orders: {count}",
  "provider.finance.breakdownTableAria": "Order breakdown by state",
  "provider.finance.stateColumn": "State",
  "provider.finance.ordersColumn": "Orders",
  "provider.finance.grossColumn": "Gross",
  "provider.finance.netColumn": "Net to you",

  // Finance net truth notes
  "provider.finance.nonEarningNote": "Cancelled and refunded orders are never paid out.",
  "provider.finance.pendingEstimateNote": "Pending states show projected net estimates until the order is completed.",
  "provider.finance.state.pending_acceptance": "Awaiting acceptance",
  "provider.finance.state.active": "In progress",
  "provider.finance.state.pending_completion": "Delivered — awaiting review",
  "provider.finance.state.completed": "Completed",
  "provider.finance.state.cancelled": "Cancelled",
  "provider.finance.state.refunded": "Refunded",
  "provider.finance.withdraw": "Withdraw funds",
  "provider.finance.noPayoutPrefix":
    "No payout account is saved. Add your account holder and IBAN in",
  "provider.finance.noPayoutSuffix":
    "before requesting a withdrawal.",
  "provider.finance.availableHint": "Ready to withdraw · no fees",
  "provider.finance.escrowHint": "Protected until completion",
  "provider.finance.monthRevenue": "This month's revenue",
  "provider.finance.activeServices": "Active services",
  "provider.finance.liveListings": "Live listings",
  "provider.finance.disputeWarning":
    "Orders under dispute review: {count}. Protected payments stay on hold until the resolution is final.",
  "provider.finance.walletTitle": "Earnings & payouts",
  "provider.finance.walletHint":
    "Earnings & payouts at a glance",
  "provider.finance.rowEscrow": "Pending earnings (net)",
  "provider.finance.rowAvailable": "Available to withdraw",
  "provider.finance.rowProcessing": "Requested / processing",
  "provider.finance.rowPaid": "Paid out to date",
  "provider.finance.scheduleTitle": "Payout schedule",
  "provider.finance.minimum": "Minimum withdrawal €50",
  "provider.finance.scheduleEscrow":
    "Payment is protected until the client confirms delivery. If no dispute is raised, it is released after the 14-day review window.",
  "provider.finance.scheduleCsv":
    "Export a CSV for your tax records, or print a receipt for any individual transaction from the list below.",
  "provider.finance.export": "Export transactions (CSV)",
  "provider.finance.transactions": "Transactions",
  "provider.finance.withdrawals": "Withdrawals",
  "provider.finance.history": "Transaction history",
  "provider.finance.historyHint":
    "Net amounts released to your available balance after the review window.",
  "provider.finance.exportShort": "Export CSV",
  "provider.finance.noTransactions": "No transactions yet",
  "provider.finance.noTransactionsText":
    "Completed orders will appear here once payment is released.",
  "provider.finance.gross": "Gross",
  "provider.finance.net": "Net",
  "provider.finance.grossEur": "Gross (EUR)",
  "provider.finance.netEur": "Net (EUR)",
  "provider.finance.receipt": "Receipt",
  "provider.finance.printReceiptAria":
    "Print receipt for order {orderId}",
  "provider.finance.print": "Print",
  "provider.finance.withdrawalsTitle": "Withdrawal requests",
  "provider.finance.withdrawalsHint":
    "Requested, processing and paid transfers.",
  "provider.finance.noWithdrawals": "No withdrawals yet",
  "provider.finance.noWithdrawalsText":
    "Your first withdrawal will appear here with its reference number.",
  "provider.finance.reference": "Reference",
  "provider.finance.destination": "Destination",
  "provider.finance.requested": "Requested",
  "provider.finance.withdrawTitle": "Withdraw funds",
  "provider.finance.withdrawSubtitle":
    "Available balance: {amount} · Minimum withdrawal €50",
  "provider.finance.amountLabel": "Amount to withdraw (€)",
  "provider.finance.amountHint": "Minimum €50 · Available {amount}",
  "provider.finance.amountRequired": "Enter an amount to withdraw.",
  "provider.finance.amountInvalid": "Enter a valid amount.",
  "provider.finance.amountMinimum": "The minimum withdrawal is €50.",
  "provider.finance.amountMax": "You can withdraw up to {amount}.",
  "provider.finance.amountNoPayout":
    "Add payout details in Settings before requesting a withdrawal.",
  "provider.finance.destinationLabel": "Destination account",
  "provider.finance.noPayoutInlinePrefix":
    "No payout account is saved. Add it in",
  "provider.finance.noPayoutInlineSuffix": " first.",
  "provider.finance.withdrawalAmount": "Withdrawal amount",
  "provider.finance.processingFee": "Processing fee",
  "provider.finance.youReceive": "You receive",
  "provider.finance.processingNote":
    "Withdrawals are reviewed and paid manually by the Germany Assist team. You can cancel while the request is still open.",
  "provider.finance.confirm": "Confirm withdrawal",
  "provider.finance.withdrawRequested":
    "Withdrawal requested. It will be reviewed by the Germany Assist team.",
  "provider.finance.withdrawalCancelled": "Withdrawal cancelled.",
  "provider.finance.noExportData":
    "There are no transactions to export yet.",
  "provider.finance.exported": "Transactions exported as CSV.",
  "provider.finance.popupBlocked": "Allow pop-ups to print a receipt.",
  "provider.finance.loading": "Loading earnings and payouts…",
  "provider.finance.receiptNumber": "Receipt number",
  "provider.finance.netToProvider": "Net to provider",
  "provider.finance.receiptTitle": "Germany Assist receipt",
  "provider.finance.receiptSubtitle": "Provider payout receipt · EUR",
  "provider.finance.receiptFooter":
    "Generated {date}. This receipt reflects the transaction data currently stored by Germany Assist.",

  // Disputes
  "provider.disputes.subtitle":
    "Disputes opened against your orders. Read the claim, respond with evidence and follow the admin decision.",
  "provider.disputes.loading": "Loading disputes…",
  "provider.disputes.emptyTitle": "No disputes in this view",
  "provider.disputes.emptyText":
    "If a client opens a dispute it will appear here with the real reason, description and order reference.",
  "provider.disputes.fallback": "Dispute",
  "provider.disputes.opened": "Opened {date}",
  "provider.disputes.resolvedSuffix": " · Resolved {date}",
  "provider.disputes.noDescription": "No description was provided.",
  "provider.disputes.orderLabel": "Order:",
  "provider.disputes.clientLabel": "Client:",
  "provider.disputes.clientUnavailable":
    "Client details unavailable",
  "provider.disputes.serviceLabel": "Service:",
  "provider.disputes.resolutionLabel": "Resolution:",
  "provider.disputes.yourResponse": "Your response:",
  "provider.disputes.orderButton": "Order",
  "provider.disputes.respond": "Respond",
  "provider.disputes.updateResponse": "Update response",
  "provider.disputes.respondTitle": "Respond to this dispute",
  "provider.disputes.respondSubtitle": "{reason} · Order #{orderId}",
  "provider.disputes.responseLabel": "Your response",
  "provider.disputes.responseHint": "Explain what happened and what you delivered, or attach your evidence. 2–2000 characters.",
  "provider.disputes.responsePlaceholder":
    "Describe your side of the order and any evidence you can share.",
  "provider.disputes.charCount": "{count}/2000 characters",
  "provider.disputes.responseMin":
    "Write a short explanation or attach at least one file.",
  "provider.disputes.responseMax": "Responses are limited to 2000 characters.",
  "provider.disputes.responseSent":
    "Your response was sent to the dispute team.",
  "provider.disputes.sendResponse": "Send response",
  "provider.disputes.attachmentsLabel": "Evidence (optional)",
  "provider.disputes.attachmentsHint":
    "Attach up to {count} PDF, JPG, PNG or WebP files (max 5 MB each).",
  "provider.disputes.attach": "Attach media",
  "provider.disputes.removeAttachment": "Remove {name}",
  "provider.disputes.fileTooLarge": "{name} is larger than 5 MB.",
  "provider.disputes.tooManyFiles": "You can attach at most {count} files.",
  "provider.disputes.attachmentFallback": "Attachment",

  // Events
  "provider.events.subtitle":
    "Free live sessions from Germany Assist and your own events. Manage schedules, registrations and published recordings in one place.",
  "provider.events.created": "Event published successfully.",
  "provider.events.create": "Create event",
  "provider.events.createSubtitle": "Publish a free live session. Attendees register through Germany Assist.",
  "provider.events.titleLabel": "Title",
  "provider.events.descriptionLabel": "Description",
  "provider.events.descriptionHint": "{count}/2000 · minimum 100 characters",
  "provider.events.thumbnailLabel": "Event image",
  "provider.events.thumbnailHint": "Optional · upload a JPG, PNG or WebP image (max 5 MB, 4:3 looks best).",
  "provider.events.thumbnailUpload": "Upload image",
  "provider.events.thumbnailChange": "Replace image",
  "provider.events.thumbnailRemove": "Remove image",
  "provider.events.thumbnailUploading": "Uploading…",
  "provider.events.thumbnailTypeError": "Choose a JPG, PNG or WebP image.",
  "provider.events.thumbnailSizeError": "The image must be 5 MB or smaller.",
  "provider.events.thumbnailUploadError": "Could not upload the image. Try again.",
  "provider.events.validation.endTime": "End time must be after the start time and cannot cross midnight.",
  "provider.events.validation.capacity": "Capacity must be a whole number between 1 and 500.",
  "provider.events.dateLabel": "Event date",
  "provider.events.startLabel": "Start time",
  "provider.events.deadlineLabel": "Registration deadline",
  "provider.events.capacityLabel": "Capacity",
  "provider.events.linkLabel": "Join link",
  "provider.events.linkHint": "Zoom, Teams or another session link. The link is only sent to confirmed registrants.",
  "provider.events.timezoneLabel": "Timezone",
  "provider.events.notesLabel": "Notes for attendees",
  "provider.events.publish": "Publish event",
  "provider.myServices.verifyToAdd": "Verify company to add services",
  "provider.myServices.verificationNotice": "Company accounts can create services after identity verification is approved. Freelancers are not affected.",
  "provider.myServices.verifyCategoryToAdd": "Verify a category to add services",
  "provider.myServices.categoryVerificationNotice":
    "Verify a category to add services. Only approved categories can be listed.",
  "provider.myServices.categoryPendingNotice":
    "Your category verification is under review. You can add services once it is approved.",
  "provider.myServices.categoryActionNotice":
    "A reviewer needs an update on your verification. Check the verification centre before adding a service.",
  "provider.myServices.priceLocked": "Price locked after purchase",
  "provider.verification.fileTooLargeNamed": "{name} is larger than 5 MB.",
  "provider.verification.selectedCount": "Documents ready to upload: {count}",
  "provider.events.loading": "Loading events…",
  "provider.events.emptyTitle": "No events in this view",
  "provider.events.emptyFiltered": "No events match these filters.",
  "provider.events.emptyText":
    "You haven't published an event yet.",
  "provider.events.liveSoon": "Live soon",
  "provider.events.host": "Host",
  "provider.events.deadline": "Registration deadline",
  "provider.events.capacity": "Capacity",
  "provider.events.registeredOf":
    "{registered} / {capacity} registered",
  "provider.events.notes": "Notes",
  "provider.events.registrationClosed": "Registration closed",
  "provider.events.registerEvent": "Register for this event",

  // Event library
  "provider.eventLibrary.subtitle":
    "Past sessions from Germany Assist and your practice. Published recordings stay here.",
  "provider.eventLibrary.upcoming": "Upcoming events",
  "provider.eventLibrary.loading": "Loading past events…",
  "provider.eventLibrary.emptyTitle": "No past events yet",
  "provider.eventLibrary.emptyText":
    "When a session finishes it will appear here. Recordings stay available once a recording link is published.",
  "provider.eventLibrary.recorded": "Recording available",
  "provider.eventLibrary.past": "Past event",
  "provider.eventLibrary.host": "Host: {host}",
  "provider.eventLibrary.openRecording": "Watch recording",
  "provider.eventLibrary.recordingPending":
    "The recording will appear here once it is published.",

  // Profile
  "provider.profile.title": "My profile",
  "provider.profile.subtitle": "Your public business profile and the private details Germany Assist uses for invoices and payouts. Account, password and notifications live in Settings.",
  "provider.profile.viewPublic": "View public profile",
  "provider.profile.privateDetails":
    "Private business details — not shown publicly",
  "provider.profile.share": "Share profile",
  "provider.profile.edit": "Edit profile",
  "provider.profile.loading": "Loading your profile…",
  "provider.profile.yourBusiness": "Your business",
  "provider.profile.registeredCompany": "Registered company",
  "provider.profile.freelancer": "Freelancer",
  "provider.profile.notVerifiedSuffix": " · not verified",
  "provider.profile.reviews": "Reviews: {count}",
  "provider.profile.liveServices": "Live services",
  "provider.profile.tabGeneral": "General",
  "provider.profile.aboutTitle": "About you",
  "provider.profile.aboutHint":
    "Shown publicly on your profile and listings",
  "provider.profile.bio": "Bio",
  "provider.profile.bioPlaceholder":
    "Add a short bio so clients understand your expertise and what makes you different.",
  "provider.profile.providerType": "Provider type",
  "provider.profile.phone": "Phone",
  "provider.profile.notVerified": "Not verified",
  "provider.profile.completeness": "Profile completeness",
  "provider.profile.photo": "Photo",
  "provider.profile.photoLabel": "Profile photo",
  "provider.profile.photoHint":
    "JPG, PNG or WebP, up to 5 MB. Clients see it on your public profile.",
  "provider.profile.uploadPhoto": "Upload photo",
  "provider.profile.changePhoto": "Change photo",
  "provider.profile.photoTypeError": "Choose a JPEG, PNG or WebP image.",
  "provider.profile.photoSizeError": "The image must be 5 MB or smaller.",
  "provider.profile.bioLabel": "Bio",
  "provider.profile.emailVerified": "Email verified",
  "provider.profile.identityVerified": "Identity verified",
  "provider.profile.oneLiveService": "At least one live service",
  "provider.profile.trustTitle": "Trust & safety",
  "provider.profile.trustEscrow":
    "Protected payments and a 14-day client review window on every order.",
  "provider.profile.trustContact":
    "Keep your contact details up to date so clients reach the right person.",
  "provider.profile.servicesTitle": "Your services",
  "provider.profile.servicesHint": "Public listings on your profile",
  "provider.profile.noServices": "No services yet.",
  "provider.profile.createFirst": "Create your first listing",
  "provider.profile.editHint":
    "Public changes are visible to clients immediately; legal entity fields stay private.",
  "provider.profile.nameRequired": "Your display name is required.",
  "provider.profile.updated": "Profile updated.",
  "provider.profile.linkUnavailable":
    "Your public profile link is not available yet.",
  "provider.profile.linkCopied": "Profile link copied.",
  "provider.profile.copyFailed": "Could not copy the link.",
  "provider.profile.displayName": "Display name",
  "provider.profile.bioHint":
    "2–3 sentences about your expertise, background and why clients should choose you.",

  // Verification
  "provider.verification.subtitle":
    "Review your verification requests and submit identity or category documents.",
  "provider.verification.requested": "New document requested",
  "provider.verification.typeIdentity": "Identity verification",
  "provider.verification.typeCategory": "Category verification",
  "provider.verification.typeBadge": "Badge verification",
  "provider.verification.badgesCardTitle": "Badges",
  "provider.verification.badgesAutomatic": "Automatic",
  "provider.verification.badgesCardHint":
    "Awarded automatically when a credential is approved.",
  "provider.verification.badgesAutomaticNote":
    "You don't need a separate badge request. We award matching badges automatically when a credential is approved.",
  "provider.verification.noneSubmitted":
    "You have not submitted any verification documents yet.",
  "provider.verification.identityMissing":
    "Identity verification has not been submitted yet.",
  "provider.verification.reviewerNotes":
    "A reviewer needs an update: {notes}",
  "provider.verification.reviewerGeneric":
    "A reviewer needs an updated document for one of your verification requests.",
  "provider.verification.uploadNow": "Upload now",
  "provider.verification.loading": "Loading verification requests…",
  "provider.verification.noDocuments": "No documents on file",
  "provider.verification.requestsOnRecord": "Requests on record: {count}",
  "provider.verification.requestsTitle": "Your verification requests",
  "provider.verification.requestsHint":
    "Documents are reviewed manually. Each request shows its current status and any reviewer note.",
  "provider.verification.emptyTitle": "Nothing submitted yet",
  "provider.verification.emptyText":
    "Once you upload an identity document it will appear here with its current review status.",
  "provider.verification.formatsInfo":
    "Accepted formats: PDF, JPG or PNG · maximum 5 MB per file. You can upload up to 10 images and 10 documents per request.",
  "provider.verification.replacementTitle":
    "Send a replacement document",
  "provider.verification.uploadTitle":
    "Submit a verification document",
  "provider.verification.uploadHint":
    "Upload identity or category documents. Your request status updates as soon as the reviewer decides.",
  "provider.verification.typeLabel": "Verification type",
  "provider.verification.relatedId": "Related category ID",
  "provider.verification.relatedIdHint":
    "Choose the category you are verifying. You can submit it together with your identity documents.",
  "provider.verification.identityApprovalNote":
    "You can submit identity and category requests at the same time. An admin approves your identity verification before the category request, so a category stays pending until your identity is approved.",
  "provider.verification.downloadDocument": "Download document",
  "provider.verification.relatedIdPlaceholder": "Paste the related ID",
  "provider.verification.categoryLabel": "Category",
  "provider.verification.selectCategory": "Select a category",
  "provider.verification.forCategory": "For {category}",
  "provider.verification.document": "Document",
  "provider.verification.documentHint": "PDF, JPG or PNG · maximum 5 MB.",
  "provider.verification.documentAria": "Verification document",
  "provider.verification.selected": "Selected: {name} ({size} KB)",
  "provider.verification.uploadReplacement": "Upload replacement",
  "provider.verification.submit": "Submit for review",
  "provider.verification.clear": "Clear",
  "provider.verification.chooseFile":
    "Choose a PDF, JPG or PNG document to upload.",
  "provider.verification.fileTooLarge":
    "The file is larger than 5 MB. Please upload a smaller document.",
  "provider.verification.relatedRequired":
    "Category requests need a category. You can leave it empty for identity verification.",
  "provider.verification.replacementUploaded":
    "Replacement document uploaded. It is back under review.",
  "provider.verification.submitted":
    "Verification document submitted. Our team will review it.",
  "provider.verification.reviewerNote": "Reviewer note: {note}",
  "provider.verification.noAttachment":
    "No document is attached to this request.",
  "provider.verification.documentAlt": "Verification document",
  "provider.verification.openDocument": "Open document",
  "provider.verification.replacementHint":
    "Upload the requested replacement in the form below.",
  "provider.verification.identityCompanyHint":
    "Company accounts: include your business registration alongside your ID document.",
  "provider.verification.onboarding.startTitle":
    "Start with identity verification",
  "provider.verification.onboarding.startBody":
    "Upload your ID document first. You can submit a category credential in the same visit — it will be reviewed after your identity is approved.",
  "provider.verification.onboarding.startCta": "Start identity verification",
  "provider.verification.onboarding.identityPendingTitle":
    "Identity under review",
  "provider.verification.onboarding.identityPendingBody":
    "You can submit your category credential now. It will be reviewed after your identity is approved.",
  "provider.verification.onboarding.identityPendingCta":
    "Start category verification",
  "provider.verification.onboarding.identityActionTitle":
    "Your identity request needs an update",
  "provider.verification.onboarding.identityActionBody":
    "Check the reviewer note on your identity request and upload a replacement document below.",
  "provider.verification.onboarding.identityApprovedTitle":
    "Identity approved",
  "provider.verification.onboarding.identityApprovedBody":
    "Submit a category credential for the category you want to sell. Only approved categories can be listed.",
  "provider.verification.onboarding.identityApprovedCta":
    "Start category verification",
  "provider.verification.onboarding.categoryPending":
    "Category credential under review.",
  "provider.verification.onboarding.categoryApprovedTitle": "Category approved",
  "provider.verification.onboarding.categoryApprovedBody":
    "Create your first service.",
  "provider.verification.onboarding.categoryApprovedCta":
    "Create your first service",
  "provider.verification.onboarding.categoryActionTitle":
    "Your category request needs an update",
  "provider.verification.onboarding.categoryActionBody":
    "Check the reviewer note on your category request and upload a replacement document below.",

  // Settings
  "provider.settings.account": "Account & security",
  "provider.settings.billing": "Payment & billing",
  "provider.settings.region": "Language & region",
  "provider.settings.subtitle":
    "Configure your account preferences, notifications, payout details and security.",
  "provider.settings.loading": "Loading settings…",
  "provider.settings.emailHint":
    "Used for login, notifications and invoices",
  "provider.settings.changePassword": "Change password",
  "provider.settings.passwordHint":
    "Use at least 8 characters with uppercase and lowercase letters, a number and a special character.",
  "provider.settings.currentPassword": "Current password",
  "provider.settings.confirmNew": "Confirm new password",
  "provider.settings.togglePassword": "Toggle password visibility",
  "provider.settings.updatePassword": "Update password",
  "provider.settings.sessionsTitle": "Active sessions",
  "provider.settings.sessionsHint":
    "Active sessions are not available here yet.",
  "provider.settings.sessionsBody":
    "Session management coming soon. We will not display invented devices or locations here. To sign out everywhere, change your password.",
  "provider.settings.payoutTitle": "Payout details",
  "provider.settings.payoutHint":
    "Where your withdrawals are sent",
  "provider.settings.holder": "Account holder",
  "provider.settings.holderPlaceholder": "Full legal name",
  "provider.settings.bank": "Bank name",
  "provider.settings.bankPlaceholder": "e.g. Deutsche Bank",
  "provider.settings.iban": "IBAN",
  "provider.settings.ibanHint":
    "Stored securely and only used for payouts.",
  "provider.settings.savePayout": "Save payout details",
  "provider.settings.payoutNote":
    "Minimum withdrawal is €50. Withdrawals are reviewed and paid manually by the Germany Assist team and are free of charge.",
  "provider.settings.regionTitle": "Language & region",
  "provider.settings.regionHint":
    "Used for dates, deadlines and scheduling",
  "provider.settings.interfaceLanguage": "Interface language",
  "provider.settings.languageHint":
    "Changes the interface language immediately.",
  "provider.settings.timezone": "Timezone",
  "provider.settings.saveTimezone": "Save timezone",
  "provider.settings.prefsSaved": "Notification preferences saved.",
  "provider.settings.regionSaved": "Region preferences saved.",
  "provider.settings.payoutSaved": "Payout details saved.",
  "provider.settings.passwordRequired":
    "Fill in your current and new password.",
  "provider.settings.passwordMismatch": "New passwords do not match.",
  "provider.settings.passwordUpdated": "Password updated.",
  "provider.settings.currentPasswordWrong": "Your current password is incorrect.",
  "provider.settings.twoFactorHint":
    "Authenticator app (TOTP). Enable it to protect your earnings and client data.",
  "provider.settings.enabled": "Enabled",
  "provider.settings.notAvailable": "Not available",
  "provider.settings.notEnabled": "Not enabled",
  "provider.settings.twoFactorUnavailable":
    "Authenticator setup is not available right now. Try again later or contact support.",
  "provider.settings.twoFactorEnabled":
    "Two-factor authentication is enabled ({method}).",
  "provider.settings.twoFactorEnabledNoMethod":
    "Two-factor authentication is enabled.",
  "provider.settings.codeLabel": "6-digit code",
  "provider.settings.codeHintCurrent":
    "Enter the current code from your authenticator app.",
  "provider.settings.disable2fa": "Disable 2FA",
  "provider.settings.disable2faLong":
    "Disable two-factor authentication",
  "provider.settings.twoFactorIntro":
    "Use any TOTP authenticator app (Google Authenticator, Authy, 1Password). We will show you a setup secret and an otpauth link — no external QR service is used.",
  "provider.settings.setupApp": "Set up authenticator app",
  "provider.settings.setupSecret": "Setup secret",
  "provider.settings.otpauthUrl": "otpauth URL",
  "provider.settings.codeHintSetup":
    "Enter the code shown in your authenticator app after adding the secret.",
  "provider.settings.verifyEnable": "Verify and enable",
  "provider.settings.twoFactorNowEnabled":
    "Two-factor authentication is now enabled.",
  "provider.settings.recoveryCodes": "Recovery codes",
  "provider.settings.recoveryHint":
    "Store these somewhere safe. Each code can be used once if you lose access to your authenticator app.",
  "provider.settings.noRecoveryCodes":
    "The server did not return recovery codes. Keep access to your authenticator app safe.",
  "provider.settings.copyRecovery": "Copy recovery codes",
  "provider.settings.codeInvalid":
    "Enter the 6-digit code from your authenticator app.",
  "provider.settings.copyClipboardFailed":
    "Could not copy to the clipboard.",
  "provider.settings.twoFactorDisabled":
    "Two-factor authentication disabled.",

  "provider.table.transaction": "Transaction",
  "provider.status.paused": "Paused",
  "provider.status.live": "Live",
  "provider.status.pendingReview": "Pending review",
  "provider.type.timelineShort": "Timeline",


  "provider.verification.hubSubtitle": "Manage your professional credentials and identity",
  "provider.verification.core": "Core verification",
  "provider.verification.identityShort": "Identity",
  "provider.verification.categoryBadges": "Category badges",
  "provider.verification.fullyVerified": "Your {label} is fully verified.",
  "provider.verification.reviewing": "Reviewing",
  "provider.verification.reviewingText": "Our team is reviewing your documents.",
  "provider.verification.rejectedText": "This verification request has been permanently declined by our compliance team.",
  "provider.verification.rejectionReason": "Rejection reason",
  "provider.verification.appeal": "Appeal to support",
  "provider.verification.appealSubject": "Verification rejection - {category}",
  "provider.verification.step": "Verification step",
  "provider.verification.referenceImage": "Reference image",
  "provider.verification.officialDocument": "Official document",
  "provider.verification.resubmit": "Resubmit fixes",
  "provider.verification.submitVerification": "Submit verification",
  "provider.verification.action": "Action",
  "provider.verification.selectImage": "Select image",
  "provider.verification.selectPdf": "Select PDF",
  "provider.verification.removeFile": "Remove file",
  "provider.verification.underReviewSuccess": "Your application is now under review.",

  // Documentation
  "provider.docs.eyebrow": "Service provider",
  "provider.docs.title": "Provider operations",
  "provider.docs.summary":
    "The working manual for your portal: every action, the page it lives on, and the order to do it in.",
  "provider.docs.scope": "Provider portal",
  "provider.docs.group.start": "Start here",
  "provider.docs.group.work": "Work",
  "provider.docs.group.money": "Money",
  "provider.docs.group.account": "Account",
  "provider.docs.help.title": "Still stuck?",
  "provider.docs.help.text":
    "Send the support team what happened and the page, order or service you attach to the report. Reports appear under Your reports with a reference number and a status.",
  "provider.docs.help.label": "Report a problem",

  "provider.docs.gettingStarted.title": "Getting started",
  "provider.docs.gettingStarted.summary":
    "Five steps from sign-up to your first live service.",
  "provider.docs.gettingStarted.s1Title": "Create your account",
  "provider.docs.gettingStarted.s1Text":
    "Choose Freelancer or Company on the sign-up page. You can continue with Google to create an email-verified account without a password, or create an account with your name, email and password. Before creating the account you must accept the Terms of Service and Privacy Policy and confirm that you are 18 or older. With email signup, open the verification link in the email, or paste the link or code on the verify screen; after verifying, sign in with your email and password to continue to your dashboard. If your email is not confirmed yet, enter your email and password on the sign-in page: it shows a verify-your-email state where you can resend the verification email, and the resend button becomes available again after a 180-second cooldown.",
  "provider.docs.gettingStarted.s2Title": "Complete your public profile",
  "provider.docs.gettingStarted.s2Text":
    "Add a photo and a bio of 10–600 characters. Only the owner account can edit the profile; team representatives see it read-only. You can also add these details later from Profile.",
  "provider.docs.gettingStarted.s3Title": "Verify your identity",
  "provider.docs.gettingStarted.s3Text":
    "In the verification centre, upload PDF, JPG or PNG files up to 5 MB each, with up to 10 files per request. Company accounts include their business registration alongside the ID document. A reviewer checks each request manually; the current status and any reviewer note appear in the verification centre. Your identity must be approved before a category credential can be approved.",
  "provider.docs.gettingStarted.s4Title": "Verify a category credential",
  "provider.docs.gettingStarted.s4Text":
    "Choose the category you want to sell and an accepted credential. Only approved categories can be listed. Matching badges are awarded automatically when a credential is approved. You can submit your identity and category requests in the same visit.",
  "provider.docs.gettingStarted.s5Title": "Publish your first service",
  "provider.docs.gettingStarted.s5Text":
    "Once your identity and category are approved, create a service and submit it for review. Its status appears in My services. A live, approved listing completes setup.",
  "provider.docs.gettingStarted.note":
    "Recommended tasks that are not required to finish setup: add payout details in Payment & billing under Settings (withdrawals are paid by manual bank transfer once your balance reaches the €50 minimum), turn on two-factor authentication in Settings, and invite your team if you own a company or school account. Verification is reviewed manually; there is no fixed review time.",

  "provider.docs.dashboard.title": "Start from your dashboard",
  "provider.docs.dashboard.summary":
    "The home screen turns orders, listings and balance into the next thing to do.",
  "provider.docs.dashboard.s1Title": "Start with your next step.",
  "provider.docs.dashboard.s1Text":
    "New providers see a setup card with the next required step and a link to the setup guide; team representatives do not see it. The card appears before the rest of the dashboard.",
  "provider.docs.dashboard.s2Title": "Read Action needed.",
  "provider.docs.dashboard.s2Text": "Action needed sits directly under the setup card. Each row explains why it is there: pending acceptance with the acceptance countdown, active work due soon or overdue, an open dispute under review, or a client-requested cancellation. Select a row to open the order; when nothing needs you, the card shows You're all caught up.",
  "provider.docs.dashboard.s3Title": "Review overview, services and events.",
  "provider.docs.dashboard.s3Text": "Below the queue, owners and team members with finance access see the earnings snapshot and the subtitle about earnings, orders and listings; operations-only team members see the snapshot about orders, listings and client activity. The services panel shows live listings, ratings and active clients, and the Events card shows the next event or No upcoming events. Badges appear only when you have active badges; there is no empty badge card.",
  "provider.docs.dashboard.s4Title": "Open the account menu from your avatar.",
  "provider.docs.dashboard.s4Text": "Select the avatar in the dashboard top bar or the main site header to open the same account menu. It links to Profile, Dashboard and Home, and includes Sign out.",
  "provider.docs.dashboard.note":
    "The verification centre badge appears when a document or category needs attention. The Privacy settings button in the sidebar footer opens analytics consent choices, where you can accept, decline or withdraw storage at any time.",

  "provider.docs.verification.title": "Get verified",
  "provider.docs.verification.summary":
    "Identity and category documents unlock the verification badge and the categories you can sell.",
  "provider.docs.verification.s1Title": "Choose the type.",
  "provider.docs.verification.s1Text":
    "The verification centre lists your verification requests above the form and shows your next step. Upload identity documents, or choose a category and an accepted credential, as PDF, JPG or PNG up to 5 MB each. Each request accepts up to 10 files, and company accounts include their business registration alongside the ID document.",
  "provider.docs.verification.s2Title": "Pick the credential.",
  "provider.docs.verification.s2Text":
    "You can submit a category request before your identity is approved — both can be sent in the same visit. For a category, choose the category and the credential you are submitting. A reviewer approves your identity request before the category, so the category waits in review. Every category request is a main category; there is no secondary category.",
  "provider.docs.verification.s3Title": "Submit and track.",
  "provider.docs.verification.s3Text":
    "Submit for review. While a request is pending or approved it cannot be submitted again; after rejection, Submit again pre-fills a fresh request for that exact credential, and when a reviewer requests a new document, Upload replacement updates that credential request. When all current types are approved, the page shows one approved summary with your credential and request counts instead of an enabled resubmission form; if another document can be submitted, use Submit another document. Each credential appears with its own status, documents and reviewer note; earlier requests remain under Earlier requests.",
  "provider.docs.verification.note":
    "Badges are awarded automatically when the matching credential is approved; you cannot request a badge separately. On Profile, approved verification shows the same automatic-badge note with Open verification centre instead of Start verification.",

  "provider.docs.services.title": "Publish and manage a service",
  "provider.docs.services.summary":
    "A listing moves from draft to review to live, and you can pause it whenever you need.",
  "provider.docs.services.s1Title": "Create the listing.",
  "provider.docs.services.s1Text":
    "Select Add service, then choose Service for a one-time offer or Course for dated cohorts. The New service page keeps one page heading, uses a single card with dividers instead of nested panels and keeps Live preview beside the form.",
  "provider.docs.services.s2Title": "Describe the offer.",
  "provider.docs.services.s2Text":
    "Add media, title, category, price, scope and delivery time. A cover image is required; you can add up to five gallery images and one short video. Only categories with an approved verification can be selected. For a one-time service, every package needs a name of 3-100 characters that is unique within the service, a price and a delivery deadline. The pricing step shows the Germany Assist commission percentage and the net amount you receive for each package or cohort.",
  "provider.docs.services.s3Title": "Schedule the course sessions.",
  "provider.docs.services.s3Text":
    "The session calendar belongs to courses only. For every cohort, click dates in the calendar to schedule one session per day, then set its start and end time. Click the selected date again to remove it, or use the same-time row to apply one time range to every scheduled day before adjusting individual days. The cohort start and end dates follow the timetable. The registration deadline is filled in automatically one day before the start date; you can change it, but it must stay before the course starts. The review step shows the hours per cohort and the total across all cohorts. One-time services are package based with a delivery deadline and have no session calendar.",
  "provider.docs.services.s4Title": "Request publish.",
  "provider.docs.services.s4Text":
    "Send the listing for review from the final step. The Germany Assist team checks it before it appears in search. If validation fails, the review step lists each item that needs fixing so you can go back and correct it.",
  "provider.docs.services.s5Title": "Run it day to day.",
  "provider.docs.services.s5Text":
    "From My services you can search and page through listings, edit and share a listing; the owner account can also pause and resume it. Archived listings are read-only, and a rejected listing shows the reason to fix.",
  "provider.docs.services.note":
    "The first image is the cover, and media changes are saved when you submit. Session calendars apply to course cohorts only; one-time services are package based.",

  "provider.docs.orders.title": "Accept and deliver an order",
  "provider.docs.orders.summary":
    "Two decisions are yours on every order: accept the work, then deliver it.",
  "provider.docs.orders.s1Title": "Choose the right view.",
  "provider.docs.orders.s1Text":
    "Orders has five views with counts from the server: All shows every status including cancelled and refunded orders; Needs action shows orders waiting for acceptance, orders where the client requested cancellation and orders with an active dispute; In progress shows active and awaiting-confirmation orders; Completed shows completed orders; Closed shows cancelled and refunded orders. Search, Service type and Sort run on the server across the whole result set, and the view, search, type, sort and page stay in the page address so reloading, back/forward and shared links keep them.",
  "provider.docs.orders.s2Title": "Accept or decline.",
  "provider.docs.orders.s2Text":
    "New orders wait in Needs action with an acceptance countdown. Accept order starts the work. Decline is in the row's More actions menu, needs a reason and returns the client's payment. Once the deadline passes, Accept and Decline are unavailable and the server rejects late responses. Acceptance and completion deadlines stay visible while they apply, including in chat, and emails or notification-centre alerts arrive 24 hours before either deadline.",
  "provider.docs.orders.s3Title": "Deliver with context.",
  "provider.docs.orders.s3Text":
    "On an active order, Deliver is the primary action in the row. Add a delivery note and confirm; the note is posted in the order chat. Deadlines follow the order status: pending acceptance shows the acceptance countdown and Accept by, active orders show Complete by with Overdue or Due soon when relevant, awaiting confirmation shows the review end date, and completed, cancelled and refunded orders show no deadline.",
  "provider.docs.orders.s4Title": "Handle cancellations and disputes.",
  "provider.docs.orders.s4Text":
    "If the client requests cancellation, agree to cancel or keep the order from More actions, with an optional note. On an active order you can also cancel from More actions; a reason is required and shared with the client. Cancelling is blocked while a dispute is open; when it succeeds the client is notified, the payment is returned, and the order closes. Orders with an active dispute appear in Needs action with a Disputed badge. When a dispute is resolved, the order stays in its lifecycle view with a Dispute resolved note; open Disputes from the sidebar for the full case.",
  "provider.docs.orders.note":
    "Views and filters stay in the page address: reloading, back/forward and shared links restore the selected view, search, type, sort and page. Counts come from the server for the whole result set. Legacy ?status= links open the matching view with a removable Status chip that keeps the exact status filter; ?status=disputed shows active disputes only. Completed orders keep their title and Completed status in this list; the client's confirmation releases the net payout, which appears in Finance.",

  "provider.docs.messages.title": "Talk to clients",
  "provider.docs.messages.summary":
    "Order and service context, files and calls stay in one conversation.",
  "provider.docs.messages.s1Title": "Open the right thread.",
  "provider.docs.messages.s1Text":
    "Search conversations or open a conversation from an order, a timeline or a service page. The order or service badge and its card keep the context visible, including the order deadline; select the linked order number or View order to open that order. On desktop, the newest conversation is selected automatically only when it is already read; unread conversations stay unread until you open them.",
  "provider.docs.messages.s2Title": "Reply with files.",
  "provider.docs.messages.s2Text":
    "Write up to 1000 characters, attach up to five files, then send. Enter sends the message. Attachments download from the message bubble, and your messages show Sent until the other participant reads them, then Seen.",
  "provider.docs.messages.s3Title": "Call from the thread.",
  "provider.docs.messages.s3Text":
    "The phone button starts an in-browser call, and the call is logged in the same conversation.",
  "provider.docs.messages.s4Title": "Know what is gated.",
  "provider.docs.messages.s4Text":
    "A service enquiry is pre-sale: a client can ask about one approved, non-paused listing before buying, and only that client, your root account and the participants can read it. Order threads need a purchase, timeline threads need an enrolment, and both are limited to the buyer or enrolled members and your team. When the client has ordered the service, the service card links to the order thread instead of the pre-sale thread.",
  "provider.docs.messages.note":
    "Providers cannot start enquiries, and a client cannot attach an enquiry to another provider's service. The Messages tab in the sidebar shows the total unread message count. On desktop, the newest conversation opens automatically only when it is already read; unread conversations stay unread until you open them.",

  "provider.docs.disputes.title": "Respond to a dispute",
  "provider.docs.disputes.summary":
    "Your response and evidence are what an admin reviews before deciding the order.",
  "provider.docs.disputes.s1Title": "Read the claim.",
  "provider.docs.disputes.s1Text": "Open Disputes and read the localised reason, the client's description, their attachments and the order it belongs to. The card shows the order status as a localised badge, the order amount, client details when available and your response deadline.",
  "provider.docs.disputes.s2Title": "Write a factual response.",
  "provider.docs.disputes.s2Text": "Between 2 and 2000 characters: what was delivered, when, and what the client received. Every response is saved in the case history so the earlier record is never lost when a dispute is reopened.",
  "provider.docs.disputes.s3Title": "Attach evidence.",
  "provider.docs.disputes.s3Text": "Add up to five files such as delivery notes, screenshots or documents, then Send response. Each submission allows five files and a dispute accepts up to ten attachments in total.",
  "provider.docs.disputes.s4Title": "Update if needed.",
  "provider.docs.disputes.s4Text": "You can revise the response while the dispute is open or in review; it locks once resolved. The admin resolution, any refund amount and the full history appear on the card.",
  "provider.docs.disputes.note": "Only clients can open a dispute; providers can respond with evidence. A provider cannot cancel an order while a dispute is open, and cancellation of an active order requires a reason.",
  "provider.docs.finance.title": "Get paid and withdraw",
  "provider.docs.finance.summary":
    "Released payments enter your available balance, and withdrawals start here.",
  "provider.docs.finance.s1Title": "Set the payout account.",
  "provider.docs.finance.s1Text":
    "Add account holder, bank name and IBAN in Payment & billing under Settings before your first withdrawal.",
  "provider.docs.finance.s2Title": "Request a withdrawal.",
  "provider.docs.finance.s2Text":
    "Select Withdraw funds, enter an amount up to your available balance and confirm. The minimum is €50 and no fee is added. Withdrawals are reviewed and paid manually by the Germany Assist team. You can cancel while the request is still open. When the button is disabled, the text beside it says why and links to Withdrawal rules. Each withdrawal shows its reference, and once an admin has processed it also shows the payout reference and any admin note on desktop and mobile.",
  "provider.docs.finance.s3Title": "Keep the record.",
  "provider.docs.finance.s3Text":
    "Transactions can be filtered above the history table by status and a from/to date range; changing a filter returns to page 1 and Clear filters resets the view. Transactions show gross and net amounts, with page controls for longer histories. On small screens the Orders by state breakdown becomes stacked rows. Print a receipt per row or export the filtered transactions as CSV.",
  "provider.docs.finance.note":
    "The earnings summary, transactions, withdrawals and payout settings load independently: if one section fails, the others stay usable and the failed section shows its error with a try-again action. A withdrawal can be cancelled while its status is still requested; cancelling asks for confirmation first.",

  "provider.docs.profile.title": "Complete your profile",
  "provider.docs.profile.summary":
    "Clients see the public part of this page before they book, so keep your bio and business details current and use View public profile to preview it.",
  "provider.docs.profile.s1Title": "Edit the essentials.",
  "provider.docs.profile.s1Text": "Select Edit profile to change your photo, display name, bio, provider type, city and country. The photo must be a JPEG, PNG or WebP image up to 5 MB; the bio must be 10–600 characters if you add one.",
  "provider.docs.profile.s2Title": "Complete the legal entity.",
  "provider.docs.profile.s2Text": "Add business email and phone, then complete the private legal details: registered legal name, registration number, VAT ID and registered address. Business email and phone are private and are not shown on the public profile. The business email is separate from your login email; only the owner account can save changes.",
  "provider.docs.profile.s3Title": "Preview, share and check setup.",
  "provider.docs.profile.s3Text": "Use View public profile, Share profile or Copy link to preview and share your public page. Profile links to Getting started, the single setup guide for your progress and remaining steps. Team representatives see the same profile with a read-only notice and no Edit action.",
  "provider.docs.profile.note": "Private legal details are never shown on your public profile. The timezone is shared with Language & region under Settings; saving it on either page updates both. Login email, password, two-factor authentication and notifications are managed in Settings, not on Profile. The Services tab was removed — manage listings from My services.",

  "provider.docs.settings.title": "Secure and configure your account",
  "provider.docs.settings.summary":
    "Security, alerts, payout details and region are all under Settings.",
  "provider.docs.settings.s1Title": "Turn on two-factor authentication.",
  "provider.docs.settings.s1Text":
    "Set up the authenticator app, enter the six-digit code and store the recovery codes.",
  "provider.docs.settings.s2Title": "Choose your alerts.",
  "provider.docs.settings.s2Text":
    "Six switches filter your provider alerts: disputes, orders, payouts, verification, client messages and badge updates. Turning a type off stops new provider notifications and emails of that type; existing alerts stay in your feed.",
  "provider.docs.settings.s3Title": "Set payout details and region.",
  "provider.docs.settings.s3Text":
    "Save account holder, bank and IBAN under Payment & billing; set interface language and timezone under Language & region. The timezone is shared with your Profile. On a device with no saved language choice, signing in applies the language saved in Settings; an explicit language chosen in the switcher is kept, and saving the region form stores the current language to your account. Your login email is read-only here; edit the business email on Profile.",
  // Timelines
  "provider.workspace.timelines": "Timelines",
  "provider.workspace.timelinesHint":
    "Members, updates and conversations per tier",
  "provider.workspace.noTimelinesTitle": "No timelines yet",
  "provider.workspace.noTimelinesText":
    "Add a timeline so clients can enroll in a dated cohort.",
  "provider.workspace.createTimeline": "Create a timeline",
  "provider.workspace.newUpdate": "New update",

  "provider.timeline.title": "Timeline",
  "provider.timeline.allTitle": "Timelines",
  "provider.timeline.allSubtitle": "Every cohort for {service}",
  "provider.timeline.currentTimelines": "Current timelines",
  "provider.timeline.previousTimelines": "Previous timelines",
  "provider.timeline.tabCurrent": "Current",
  "provider.timeline.tabPrevious": "Previous",
  "provider.timeline.noCurrentTitle": "No current timelines",
  "provider.timeline.noCurrentText":
    "Every timeline for this service has ended or been archived.",
  "provider.timeline.noPreviousTitle": "No previous timelines",
  "provider.timeline.noPreviousText":
    "Timelines move here after their end date or when you archive them.",
  "provider.timeline.createFirst": "Create a timeline",
  "provider.timeline.upcoming": "Upcoming",
  "provider.timeline.ongoing": "Ongoing",
  "provider.timeline.ended": "Ended",
  "provider.timeline.archived": "Archived",
  "provider.timeline.membersAndCapacity": "{count} enrolled · {capacity} seats",
  "provider.timeline.redirectFailed":
    "This timeline could not be opened. It may have been archived.",
  "provider.timeline.backToServices": "Back to my services",
  "provider.timeline.loading": "Opening timeline…",
  "provider.timeline.loadingComments": "Loading comments…",
  "provider.timeline.noComments": "No comments yet. Start the conversation.",
  "provider.timeline.reply": "Reply",
  "provider.timeline.replyingTo": "Replying to {name}",
  "provider.timeline.cancelReply": "Cancel reply",
  "provider.timeline.replyPlaceholder": "Write a reply…",
  "provider.timeline.commentPlaceholder": "Write a comment…",
  "provider.timeline.send": "Send",
  "provider.timeline.postedToast": "Update posted to this timeline.",
  "provider.timeline.notFoundTitle": "Timeline not available",
  "provider.timeline.notFoundText":
    "This timeline does not belong to the selected service.",
  "provider.timeline.backToService": "Back to service",
  "provider.timeline.loadError": "This timeline could not be loaded.",
  "provider.timeline.missingTier":
    "This timeline may have been archived or removed.",
  "provider.timeline.tier": "Timeline tier",
  "provider.timeline.heroHint": "{count} of {capacity} seats filled",
  "provider.timeline.memberCount": "{count} members",
  "provider.timeline.memberOne": "{count} member",
  "provider.timeline.commentCount": "{count} comments",
  "provider.timeline.members": "Members",
  "provider.timeline.membersHint": "People enrolled in this timeline",
  "provider.timeline.seatsLeft": "Seats left",
  "provider.timeline.capacityHint": "{capacity} seats",
  "provider.timeline.unlimited": "unlimited",
  "provider.timeline.price": "Price",
  "provider.timeline.priceHint": "One-time tier price",
  "provider.timeline.ends": "Ends",
  "provider.timeline.deadlineHint": "Registration closes {date}",
  "provider.timeline.updates": "Updates",
  "provider.timeline.membersTab": "Members",
  "provider.timeline.composerTitle": "Share an update",
  "provider.timeline.composerHint": "Visible to members of {label}",
  "provider.timeline.composerPlaceholder": "What should your members know?",
  "provider.timeline.pinThis": "Pin this update",
  "provider.timeline.characterCount": "{count}/1000",
  "provider.timeline.postUpdate": "Post update",
  "provider.timeline.loadingFeed": "Loading updates…",
  "provider.timeline.emptyFeedTitle": "No updates yet",
  "provider.timeline.emptyFeedText": "Post the first update for {label}.",
  "provider.timeline.writeFirst": "Write the first update",
  "provider.timeline.attachMedia": "Attach media",
  "provider.timeline.pinned": "Pinned",
  "provider.timeline.update": "Update",
  "provider.timeline.you": "You",
  "provider.timeline.commentOne": "{count} comment",
  "provider.timeline.comments": "{count} comments",
  "provider.timeline.hideThread": " · hide",
  "provider.timeline.openThread": " · open",
  "provider.timeline.loadMore": "Load more updates",
  "provider.timeline.viewAll": "View all",
  "provider.timeline.loadingMembers": "Loading members…",
  "provider.timeline.noMembersTitle": "No members yet",
  "provider.timeline.noMembersText":
    "When someone enrolls in {label}, they appear here.",
  "provider.timeline.messageMember": "Message {name}",
  "provider.timeline.moreMembers": "+{count} more members",
  "provider.timeline.aboutTier": "About this tier",
  "provider.timeline.aboutHint": "Dates and capacity",
  "provider.timeline.starts": "Starts",
  "provider.timeline.registrationCloses": "Registration closes",
  "provider.timeline.membersTableHint":
    "Enrolled clients and their order status",
  "provider.orders.accept": "Accept order",
  "provider.orders.decline": "Decline",
  "provider.orders.accepted": "Order accepted.",
  "provider.orders.declined": "Order declined and refunded.",
  "provider.orders.cancelled": "Order cancelled and client refunded.",
  "provider.orders.acceptExpired":
    "The acceptance window has passed — the order may be cancelled automatically.",
  "provider.orders.acceptWithinDay": "Accept within {days} day {hours} h",
  "provider.orders.acceptWithinDays": "Accept within {days} days {hours} h",
  "provider.orders.acceptWithinHours": "Accept within {hours} h",
  "provider.orders.acceptWithinMinutes": "Accept within {minutes} min",
  "provider.orders.acceptHint":
    "Accept to start work. If you decline, the client is refunded and the order closes.",
  "provider.orders.reviewEnds": "Client review ends {date}",
  "provider.orders.cancellationRequested": "Client requested cancellation",
  "provider.orders.cancellationBannerTitle":
    "The client asked to cancel this order",
  "provider.orders.cancellationBannerBody":
    "Agree to cancel to return the client's payment and close the order. If work is already underway, message the client first.",
  "provider.orders.clientReason": "Client's reason: {reason}",
  "provider.orders.agreeCancel": "Agree to cancel",
  "provider.orders.agreeCancelRefund": "Agree to cancel and refund",
  "provider.orders.keepOrder": "Keep order",
  "provider.orders.declineTitle": "Decline this order?",
  "provider.orders.declineSubtitle":
    "The client is refunded in full. Tell them what was missing so they can adjust the request.",
  "provider.orders.declineIntro":
    "Declining {service} for {client} closes the order and returns the payment to the client.",
  "provider.orders.declineReasonLabel": "Reason",
  "provider.orders.declineReasonHint": "Required. This is shared with the client.",
  "provider.orders.declineReasonPlaceholder":
    "e.g. The requested date is outside my availability.",
  "provider.orders.declineReasonRequired":
    "Add a short reason so the client knows why.",
  "provider.orders.declineConfirm": "Decline and refund",
  "provider.orders.cancelTitle": "Agree to cancel this order?",
  "provider.orders.cancelSubtitle":
    "The client asked to cancel. Confirming returns the payment to the client and closes the order.",
  "provider.orders.cancelIntro":
    "{client} asked to cancel {service}. You can add a short note for the record.",
  "provider.orders.cancelNoteLabel": "Note (optional)",
  "provider.orderDetail.acceptedAt": "Accepted",
  "provider.orderDetail.deliveredAt": "Delivered",
  "provider.orderDetail.completionDeadline": "Completion deadline",
  "provider.orderDetail.acceptanceDeadline": "Accept by",
  "provider.profile.badgesTitle": "Badges",
  "provider.profile.badgesHint":
    "Qualification badges stay active while the credential is valid; performance badges are re-evaluated regularly.",
  "provider.profile.qualificationBadge": "Qualification",
  "provider.profile.performanceBadge": "Performance",
  "provider.profile.badgeAwarded": "Awarded {date}",
  "provider.profile.badgeExpires": "Expires {date}",
  "provider.badge.certified_teacher.name": "Certified Teacher",
  "provider.badge.certified_teacher.description":
    "Teaching credential for Goethe, TELC, TestDaF or an equivalent exam.",
  "provider.badge.certified_examiner.name": "Certified Examiner",
  "provider.badge.certified_examiner.description":
    "Certified examiner for a recognised German language exam.",
  "provider.badge.expert_teacher.name": "Expert Teacher",
  "provider.badge.expert_teacher.description":
    "University degree in Germanistics (DaF/DaZ).",
  "provider.badge.certified_exam_center.name": "Certified Exam Center",
  "provider.badge.certified_exam_center.description":
    "Accredited official exam centre.",
  "provider.badge.certified_coach.name": "Certified Coach",
  "provider.badge.certified_coach.description":
    "ICF, EMCC or equivalent professional coaching credential.",
  "provider.badge.german_market_expert.name": "German Market Expert",
  "provider.badge.german_market_expert.description":
    "Documented German-market coaching experience.",
  "provider.badge.sworn_translator.name": "Sworn Translator",
  "provider.badge.sworn_translator.description":
    "Court-appointed sworn translator with official stamp.",
  "provider.badge.certified_translator.name": "Certified Translator",
  "provider.badge.certified_translator.description":
    "Official translation or linguistics degree.",
  "provider.badge.licensed_agency.name": "Licensed Agency",
  "provider.badge.licensed_agency.description":
    "Commercial recruitment licence verified.",
  "provider.badge.certified_recruiter.name": "Certified Recruiter",
  "provider.badge.certified_recruiter.description":
    "Documented placement track record.",
  "provider.badge.licensed_consultant.name": "Licensed Consultant",
  "provider.badge.licensed_consultant.description":
    "Licensed or registered immigration consultancy.",
  "provider.badge.certified_consultant.name": "Certified Consultant",
  "provider.badge.certified_consultant.description":
    "Anonymised visa-granted cases verified.",
  "provider.badge.recognition_expert.name": "Recognition Expert",
  "provider.badge.recognition_expert.description":
    "Verified Defizitbescheid or Approbation case evidence.",
  "provider.badge.local_relocation_expert.name": "Local Relocation Expert",
  "provider.badge.local_relocation_expert.description":
    "Proof of local residence and relocation experience.",
  "provider.badge.admission_expert.name": "Admission Expert",
  "provider.badge.admission_expert.description":
    "Documented university admission placements.",
  "provider.badge.top_rated.name": "Top Rated",
  "provider.badge.top_rated.description":
    "Top 10% of the category, 4.5+ rating and 95% on-time delivery.",
  "provider.badge.rising_star.name": "Rising Star",
  "provider.badge.rising_star.description":
    "Joined within 6 months, 4.5+ rating and no provider cancellations.",
  "provider.badge.lightning_responder.name": "Lightning Responder",
  "provider.badge.lightning_responder.description":
    "95% of first replies within 2 hours.",
  "provider.badge.trusted_expert.name": "Trusted Expert",
  "provider.badge.trusted_expert.description":
    "99% completion rate over the last 6 months.",
  "provider.profile.categoriesTitle": "Verification categories",
  "provider.profile.categoriesHint":
    "Approved categories you are verified for. Every category is a main category.",
  "provider.profile.noCategories": "No approved categories yet.",
  "provider.profile.startVerification": "Start verification",
  "provider.profile.unknownCategory": "Category",
  "provider.profile.school": "School",
  "provider.profile.legalEntity": "Legal entity & location",
  "provider.profile.locationLegal": "Location & legal entity",
  "provider.profile.legalName": "Registered legal name",
  "provider.profile.registrationNumber": "Registration number",
  "provider.profile.vatId": "VAT ID",
  "provider.profile.legalAddress": "Registered address",
  "provider.profile.city": "City",
  "provider.profile.country": "Country",
  "provider.profile.timezone": "Timezone",
  "provider.profile.timezoneHint": "IANA name, e.g. Europe/Berlin",
  "provider.verification.credentialLabel": "Credential you are submitting",
  "provider.verification.credentialHint": "Accepted for this category: {credentials}",
  "provider.verification.credentialBadgeHint":
    "Pick the credential this badge request is based on.",
  "provider.verification.credentialRequired":
    "Select which credential you are submitting for this category.",
  "provider.verification.selectCredential": "Select a credential",
  "provider.events.edit": "Edit",
  "provider.events.editTitle": "Edit event",
  "provider.events.editSubtitle":
    "Update the session details and publish the recording once it is ready.",
  "provider.events.recordingUrlLabel": "Recording URL",
  "provider.events.recordingUrlHint": "Optional · publish the session recording for attendees after it ends.",
  "provider.events.recordingRequired": "No recording yet. Add the recording URL so attendees can watch it.",
  "provider.events.updated": "Event updated.",
  "provider.eventLibrary.recordingPendingBadge": "Recording pending",
  "provider.timeline.cohortChat": "Cohort chat",
  "provider.timeline.cohortChatTitle": "Cohort chat",
  "provider.timeline.cohortChatHint":
    "One conversation for everyone enrolled in this cohort. Messages live in your inbox.",
  "provider.timeline.cohortChatBody":
    "This chat is shared with {count} enrolled members. Use it for questions about the schedule, materials and group work.",
  "provider.timeline.cohortChatLoading": "Opening the cohort conversation…",
  "provider.timeline.cohortChatNote":
    "Opens in Messages so attachments, read receipts and moderation keep working.",
  "provider.timeline.cohortChatEmptyTitle": "No conversation yet",
  "provider.timeline.cohortChatEmptyText":
    "Open the chat to start the shared conversation for this cohort.",
  "provider.timeline.openCohortChat": "Open cohort chat",
  "provider.timeline.startCohortChat": "Start cohort chat",
  "provider.orderDetail.scheduleTitle": "Session schedule",
  "provider.orderDetail.scheduleHint":
    "The dates and times the client booked. Reschedule them from the service editor.",
  "provider.orderDetail.meetingLink": "Open meeting link",
  "provider.messages.backToList": "Back to conversations",
  "provider.serviceEditor.loadErrorTitle": "Could not load this service",
  "provider.settings.loadErrorTitle": "Could not load settings",
  "provider.finance.exportedCount": "Exported transactions as CSV: {count}",
  "provider.timeline.archive": "Archive",
  "provider.timeline.archiveTitle": "Archive this timeline?",
  "provider.timeline.archiveSubtitle": "Archived timelines move to Previous and stop accepting new enrollments.",
  "provider.timeline.archiveBody": "Members of {label} keep access to updates and the cohort chat.",
  "provider.timeline.archiveConfirm": "Archive timeline",
  "provider.timeline.archivedToast": "Timeline archived.",
  "provider.timeline.createdToast": "Timeline created.",
  "provider.events.ownedBadge": "Your event",
  "provider.events.platformBadge": "Platform",
  "provider.events.markCompleted": "Mark completed",
  "provider.events.cancelEvent": "Cancel event",
  "provider.events.archiveEvent": "Archive",
  "provider.events.statusUpdated": "Event status updated.",
  "provider.events.statusConfirmTitle": "{action}?",
  "provider.events.statusConfirmAction": "Confirm",
  "provider.docs.events.title": "Create and manage events",
  "provider.docs.events.summary": "Publish free live sessions and manage registrations, recordings and comments. Provider owners and provider representatives can both manage their organisation's events.",
  "provider.docs.events.s1Title": "Create an event.",
  "provider.docs.events.s1Text": "Select Create event and fill in the shared event form: title, description, event image, date, start and end time, timezone, registration deadline, capacity and join link. The form validates every field before publishing and starts with sensible defaults (date in 14 days, deadline two days earlier, 18:00–19:00 Europe/Berlin, capacity 50, 1–500 allowed). Every event is free — there is no pricing field. After the session, add the recording URL with Add recording on the card, in Details → Recording, or in Edit; publishing it emails confirmed registrants. The end time must be after the start time on the same day, and the join link is only sent to confirmed registrants.",
  "provider.docs.events.s2Title": "Find and filter events.",
  "provider.docs.events.s2Text": "Use the single Events | Past sessions view switch at the top. In Events view, the labelled Search box searches title, description and host, Show filters All hosts, Your events and Platform, and Status filters All, Active, Completed, Cancelled and Archived with counts. Active and Upcoming filtered lists sort soonest first; All, past and completed lists sort newest first. One muted summary line below the filters shows your own and platform event counts when they are non-zero — there is no banner or stat strip. Refresh reloads the current filters and page. Select Event guide in the header to open this guide.",
  "provider.docs.events.s3Title": "Track lifecycle and status.",
  "provider.docs.events.s3Text": "Each card shows your ownership (Your event or Platform) and its lifecycle: Upcoming, Live soon, Ended — needs completion, Completed, Recording pending, Recording available, Cancelled or Archived. Past active events stay active until you mark them completed; status is never changed automatically. Mark completed is available on active owned events on the card and in the Details footer. Cancel event lives in the More actions menu or the Details footer and asks for confirmation; cancelling hides the event from public listings and emails confirmed registrants. Completed and cancelled events can be archived; archived events are read-only for providers and only admins can reactivate them. Platform events are managed by Germany Assist and are read-only for providers. Reminder emails go out 24 hours and 1 hour before the start. Both the provider owner and provider representatives can create, edit and manage their organisation's events. Cards also show seats taken as a percentage so nearly full and full sessions are easy to spot.",
  "provider.docs.events.note": "Recording URL is only editable from Edit after the session. Every event is free — no pricing is shown. Past sessions live in the Past sessions view of the same Events page. Open Event guide from the Events header to return to this guide.",
  "provider.docs.timeline.title": "Run course timelines",
  "provider.docs.timeline.summary": "Create cohorts, open the member workspace and archive finished timelines.",
  "provider.docs.timeline.s1Title": "Create a timeline.",
  "provider.docs.timeline.s1Text": "Open a course from My services or its Timelines page and select Create a timeline. Set the cohort label, price, capacity, registration deadline, start date and end date.",
  "provider.docs.timeline.s2Title": "Post updates and reply.",
  "provider.docs.timeline.s2Text": "Open a timeline to post updates, pin important posts and reply to member comments. Members see updates and the cohort chat.",
  "provider.docs.timeline.s3Title": "Archive a timeline.",
  "provider.docs.timeline.s3Text": "Use Archive on a timeline card to move it to Previous. Enrolled members keep access to its updates and cohort chat.",
  "provider.docs.timeline.note": "Cohort dates are set from the timeline dialog; edit the course listing itself from My services.",
  "provider.dashboard.totalOrders": "Total orders",
  "provider.orderDetail.loadErrorTitle": "We could not load this order",
  "provider.orderDetail.loadErrorText": "Check your connection and try again.",
  "provider.orderDetail.optionLabel": "Package / cohort",
  "provider.orderDetail.cohortDates": "Cohort dates",
  "provider.verification.alreadyApproved": "This verification is already approved. You do not need to submit it again.",
  "provider.verification.alreadyPending": "This verification is already under review. Wait for the reviewer before sending it again.",
  "provider.profile.loadErrorTitle": "Profile unavailable",
  "provider.profile.emailInvalid": "Enter a valid email address.",
  "provider.profile.bioLength": "Bio must be between 10 and 600 characters.",
  "provider.messages.cohortChat": "Cohort chat",
  "provider.messages.cohortChatHint": "This conversation is the shared chat for an enrolled course cohort. Everyone enrolled in the cohort can read and write here.",
  "provider.messages.orderContext.service": "Service",
  "provider.messages.orderContext.timeline": "Timeline",
  "provider.messages.orderContext.oneTime": "One-time",
  "provider.messages.orderContext.provider": "Provider: {name}",
  "provider.messages.orderContext.client": "Client: {name}",
  "provider.settings.codeOrRecoveryInvalid": "Enter the 6-digit authenticator code or a recovery code like ABCDE-12345.",
  "provider.settings.twoFactorOwnerOnly": "Only the provider owner account can set up or disable two-factor authentication for this team.",
  "provider.settings.payoutOwnerOnly": "Only the provider owner account can view or change payout details.",
  "provider.verification.credentialNames.teaching_certificate": "Teaching certificate (Goethe/TELC/TestDaF)",
  "provider.verification.credentialNames.examiner_certification": "Examiner certification (Goethe/TELC/TestDaF)",
  "provider.verification.credentialNames.germanistics_degree": "Germanistics degree (DaF/DaZ)",
  "provider.verification.credentialNames.exam_center_accreditation": "Exam centre accreditation",
  "provider.verification.credentialNames.coaching_credentials": "ICF/EMCC credential",
  "provider.verification.credentialNames.coaching_case_studies": "Coaching case studies",
  "provider.verification.credentialNames.sworn_translator_appointment": "Court appointment (Bestallungsurkunde)",
  "provider.verification.credentialNames.translation_degree": "Translation degree",
  "provider.verification.credentialNames.recruitment_license": "Recruitment licence",
  "provider.verification.credentialNames.recruitment_track_record": "Placement track record",
  "provider.verification.credentialNames.visa_legal_license": "Legal licence/business registration",
  "provider.verification.credentialNames.visa_success_documents": "Anonymised visa-granted documents",
  "provider.verification.credentialNames.recognition_cases": "Defizitbescheid/Approbation cases",
  "provider.verification.credentialNames.recognition_business_registration": "Business registration",
  "provider.verification.credentialNames.relocation_residency_proof": "Proof of residence in Germany",
  "provider.verification.credentialNames.relocation_experience": "Relocation experience",
  "provider.verification.credentialNames.admission_placements": "Admission placements",
  "provider.verification.credentialNames.admission_language_proof": "C1/TestDaF certificate",
  "provider.finance.cancelWithdrawalTitle": "Cancel this withdrawal?",
  "provider.finance.cancelWithdrawalBody": "The {amount} withdrawal to {destination} will be cancelled and the amount returns to your available balance.",
  "provider.finance.cancelWithdrawalConfirm": "Cancel withdrawal",
  "provider.finance.cancelWithdrawalKeep": "Keep withdrawal",
  "provider.finance.cancelling": "Cancelling…",
  "provider.myServices.searchAria": "Search your services",

  "provider.disputes.resolution.buyerWon": "Client won",
  "provider.disputes.resolution.providerWon": "Provider won",
  "provider.disputes.resolution.cancelled": "Cancelled",

  "provider.docs.notifications.title": "Track notifications",
  "provider.docs.notifications.summary":
    "Your notification feed collects order, dispute, finance, verification and platform alerts in one place.",
  "provider.docs.notifications.s1Title": "Read the unread feed.",
  "provider.docs.notifications.s1Text":
    "Notifications open on the Unread tab. Filter by Unread, All or Read, category, time period or Urgent only; active filters stay in the page URL and can be cleared.",
  "provider.docs.notifications.s2Title": "Open the related record.",
  "provider.docs.notifications.s2Text":
    "Select a notification title or action to mark it read and jump to its order, service, dispute, message, finance or verification page. Expand Details when an alert includes extra fields.",
  "provider.docs.notifications.s3Title": "Control read state.",
  "provider.docs.notifications.s3Text":
    "Use the read toggle on a card to switch one notification between read and unread, or Mark all as read to clear every unread alert. Undo restores everything Mark all read changed.",
  "provider.docs.notifications.s4Title": "Choose which alerts you receive.",
  "provider.docs.notifications.s4Text":
    "Open Notification settings to manage which alert types your team receives on the Notifications tab under Settings. Turning a type off stops new notifications and emails of that type; existing alerts stay in your feed.",
  "provider.docs.notifications.note":
    "Read state and notification settings apply to your whole provider team. The Notifications tab in the sidebar and the topbar bell show the unread count; opening a notification marks it read.",

  "provider.docs.serviceConsole.title": "Run a service workspace",
  "provider.docs.serviceConsole.summary":
    "Every listing has a workspace with its metrics, clients or students, offerings, timelines and reviews.",
  "provider.docs.serviceConsole.s1Title": "Open the listing console.",
  "provider.docs.serviceConsole.s1Text":
    "From My services select View on a listing. The workspace shows the status, thumbnail and type-aware metrics: one-time services show Bookings and Gross booking value, while courses show Enrollments and Gross enrollment value. Active now, Revenue and Rating stay visible for every listing.",
  "provider.docs.serviceConsole.s2Title": "Work with clients or enrolled students.",
  "provider.docs.serviceConsole.s2Text":
    "For one-time services the table lists clients and booked orders; for courses it lists enrolled students. Search by name, email or order, filter by order status and page through results. Message opens the order conversation, and Order opens the order detail.",
  "provider.docs.serviceConsole.s3Title": "Manage offerings and timelines.",
  "provider.docs.serviceConsole.s3Text":
    "The side panel lists each package or cohort with its booking or enrollment count: Bookings per option for one-time services, Enrollment per option for courses. Only courses show Current and Previous timelines, let you create a timeline and open a timeline workspace or start a new update.",
  "provider.docs.serviceConsole.s4Title": "Use the listing actions.",
  "provider.docs.serviceConsole.s4Text":
    "Edit updates the listing, Share copies its public link, Submit for review sends a draft or rejected listing to review, and the owner account can Pause or Resume an approved listing. View public page opens the live page when it is online. While you are signed in as the provider, that page shows an owner bar with Back to workspace and, when your account can update the listing, Edit service instead of client booking, enquiry and favourite actions.",
  "provider.docs.serviceConsole.note":
    "Paused or archived listings are not visible to clients; archived listings are read-only in the editor.",

  "provider.docs.eventLibrary.title": "Browse past sessions",
  "provider.docs.eventLibrary.summary": "Find finished sessions and published recordings from the same Events page. Provider owners and representatives see the same organisation events.",
  "provider.docs.eventLibrary.s1Title": "Open past sessions.",
  "provider.docs.eventLibrary.s1Text": "Open Events and select Past sessions in the view switch. The page heading stays Events; the Past sessions panel owns its Search, Recording status (All recordings, Recorded, Pending) and Host (All hosts, Your events, Platform) filters, and shows the total as a neutral count (Sessions: {count}).",
  "provider.docs.eventLibrary.s2Title": "Watch a published recording.",
  "provider.docs.eventLibrary.s2Text": "A Recording available badge means the host published a recording; select Watch recording to open it. Recording pending means no link has been published yet. Past sessions sort newest first. A past active event stays in Events view as Ended — needs completion until its owner marks it completed.",
  "provider.docs.eventLibrary.s3Title": "Go back to managed events.",
  "provider.docs.eventLibrary.s3Text": "Select Events next to Past sessions to return to upcoming and managed events. Both views live under the same Events navigation item, and Refresh in the Past sessions panel reloads the current search and filters.",
  "provider.docs.eventLibrary.note":
    "Cancelled and archived sessions are excluded from Past sessions. Published recordings also appear on their public event pages.",

  "provider.docs.report.title": "Report a problem",
  "provider.docs.report.summary":
    "Use the support form when something is wrong or you need help from the Germany Assist team.",
  "provider.docs.report.s1Title": "Describe the issue.",
  "provider.docs.report.s1Text":
    "Open Report a problem, choose a topic, add a short subject and explain what happened. The page you came from is attached automatically when available, and you can choose a related order or service or remove the attached context on the form.",
  "provider.docs.report.s2Title": "Send the report.",
  "provider.docs.report.s2Text":
    "Select Send report. The confirmation shows your reference number, and the report appears under Your reports with its current status.",
  "provider.docs.report.s3Title": "Check your report or email support.",
  "provider.docs.report.s3Text":
    "Your reports lists every report you sent with its status and submitted date. If you cannot use the form, email the support address shown on the page.",
  "provider.docs.report.note":
    "Never include passwords, card numbers or full bank details in a support report.",

  "provider.docs.orders.s5Title": "Use the row controls and detail page.",
  "provider.docs.orders.s5Text":
    "Each row or card has at most three controls: the primary action (Accept order or Deliver), Details and More actions. More actions holds Decline, Agree to cancel or Cancel order, Message client and, for timeline orders, Open timeline. Select Details to open the order detail page with the client, package or cohort, amount, deadlines, session schedule, meeting link and dispute status. On the order detail page, Deliver order or Accept order sits in the page header, Message client stays in the client card, and Cancel order or Decline lives in the header More actions menu with confirmation. Desktop and mobile show the same actions, deadlines and counts.",

  "provider.docs.timeline.s4Title": "See members and open the cohort chat.",
  "provider.docs.timeline.s4Text":
    "The Members tab lists enrolled clients with status, payment and links to message them or open their order. Opening the Cohort chat tab only checks whether the cohort conversation already exists; select Start cohort chat to create it, after which Open cohort chat opens the thread in Messages.",

  "provider.docs.finance.s4Title": "Know which money actions are owner-only.",
  "provider.docs.finance.s4Text": "Finance access is permission-based. Team members without finance access cannot open Finance; those with finance access can view balances, transactions and withdrawal history. Only the owner can view or save payout details, request or cancel withdrawals, or change two-factor authentication.",

  "provider.docs.finance.s5Title": "See where every order stands.",
  "provider.docs.finance.s5Text":
    "Orders by state shows the order count, gross amount and Net to you for every order state. Cancelled and refunded rows show — for Net to you and are never paid out. Pending states show projected net estimates until the order is completed; only completed orders count as released total earnings, net of the Germany Assist fee. The commission percentage displayed during service creation is the same rate applied here.",
  "provider.docs.profile.s4Title": "Check badges and verified categories.",
  "provider.docs.profile.s4Text": "Verification & badges shows your identity verification status, approved verification categories and active qualification or performance badges. Unresolved category requests are hidden instead of showing placeholder labels. Qualification badges are awarded automatically when the matching credential is approved. When approved verification exists but no badge is listed yet, Profile shows that same automatic-badge note with Open verification centre; Start verification appears only when verification is still missing.",
  "provider.docs.profile.s5Title": "Request account deletion safely.",
  "provider.docs.profile.s5Text": "In the Danger zone at the bottom of Profile you can request account deletion. The account is deactivated immediately, the public profile and services are hidden, and new orders, chats, bookings and events are blocked. After the fixed 14-day waiting period, the hourly worker anonymizes your personal data; you can cancel any time before execution from the dashboard banner or Profile. Before submitting you choose a reason (details are required for Other and capped at 500 characters), clear blockers, type a confirmation phrase, accept three acknowledgements and re-authenticate with your password, a one-time email code (passwordless accounts) or a 2FA code. Admins can see your reason and notes, so do not include unnecessary sensitive details. Deletion is blocked while you have an available balance, a requested or processing withdrawal, unsettled pending earnings, open orders or disputes, or (for owners) remaining team members, active approved services or active events. A password or 2FA change within 24 hours also locks deletion. Save payout details and withdraw available funds first; a balance under €50 can use the final-balance withdrawal from the deletion flow, and deletion stays blocked until that withdrawal is marked paid. If a request is blocked at execution, resolve the blockers and resubmit to start a new 14-day window. Admin and super admin accounts cannot self-delete. Financial records stay pseudonymized for legal retention.",

  "provider.docs.settings.s4Title": "Change your password.",
  "provider.docs.settings.s4Text":
    "Under Account & security, enter your current password and choose a new one. Use at least 8 characters with uppercase and lowercase letters, a number and a special character. If the current password is incorrect, the error appears beneath that field and you can correct it without being signed out. Other validation errors appear inline and focus moves to the first invalid field.",
  "provider.docs.settings.s5Title": "Set up a first password after Google sign-in.",
  "provider.docs.settings.s5Text":
    "If your account has no password yet, Account & security shows Set up a password instead of Change password. Choose Send code, then enter the 6-digit code sent to your account email, a new password and its confirmation. The code expires after 10 minutes, works once, and a newer code invalidates earlier ones. If two-factor authentication is enabled, also enter your authenticator or recovery code. After setup, use Change password for later updates.",
  "provider.docs.settings.note":
    "Only the owner account can set up or disable two-factor authentication and view or change payout details; representatives see read-only notices. The login email used to sign in cannot be edited from Settings. Settings has four tabs: Account & security, Notifications, Payment & billing and Language & region.",


  // Portal improvements
  "provider.orders.acceptExpiredCopy": "The acceptance window has passed — this order can no longer be accepted or declined.",
  "provider.orders.acceptExpiredAction": "Acceptance window expired",
  "provider.orders.cancelOrder": "Cancel order",
  "provider.orders.cancelOwnTitle": "Cancel this order?",
  "provider.orders.cancelOwnSubtitle": "The client is refunded in full. Tell them why by adding a note for the record.",
  "provider.orders.cancelOwnIntro": "Cancelling {service} for {client} closes the order and returns the payment to the client.",
  "provider.orders.cancelOwnConfirm": "Cancel order and refund",
  "provider.finance.filterAria": "Filter transactions",
  "provider.finance.filterStatus": "Status",
  "provider.finance.filterAllStatuses": "All statuses",
  "provider.finance.filterFrom": "From",
  "provider.finance.filterTo": "To",
  "provider.finance.clearFilters": "Clear filters",
  "provider.finance.loadingTransactions": "Loading transactions…",
  "provider.finance.noFilteredTransactions": "No transactions match these filters",
  "provider.finance.noFilteredTransactionsText": "Try a different status or date range, or clear the filters.",
  "provider.finance.loadingWithdrawals": "Loading withdrawals…",
  "provider.finance.payoutReference": "Payout reference",
  "provider.finance.adminNote": "Admin note",
  "provider.finance.payoutSettingsError": "Could not load your payout settings: {message}",
  "provider.finance.loadingSettings": "Loading payout settings…",
  "provider.events.ownStatsTitle": "Your events",
  "provider.events.platformStatsTitle": "Platform events",
  "provider.events.ownActive": "Your active events",
  "provider.events.ownRegistrations": "Registrations for your events",
  "provider.events.ownCompleted": "Your completed events",
  "provider.events.platformActive": "Platform active events",
  "provider.events.platformRegistrations": "Platform registrations",
  "provider.events.platformCompleted": "Platform completed events",
  "provider.events.statusConfirmBodyImmediate": "Update the status of {title}? This takes effect immediately.",
  "provider.profile.businessEmail": "Business email",
  "provider.profile.businessEmailHint": "Used for business contact and invoices. This is separate from the email you sign in with; your login email is managed in Settings.",
  "provider.profile.businessEmailInvalid": "Enter a valid business email address.",
  "provider.profile.timezoneSharedHint": "Also used for notifications and scheduling in Settings.",
  "provider.settings.loginEmail": "Login email",
  "provider.settings.loginEmailHint": "Use this email to sign in. It is managed by your account and cannot be edited here; your public business email is edited on the Profile page.",
  "provider.settings.timezoneHint": "Used for schedules and deadlines. Profile and Settings share this saved timezone.",
  "provider.docs.events.s4Title": "Open details and manage registrations.",
  "provider.docs.events.s4Text": "Select Details to open the tabbed event sheet: Overview, Registrations and Comments. Overview shows the image, description, host, deadline, capacity, notes, join link and recording link, and View public page only when the event is publicly visible. Registrations (on your own events) has search and status filters, cards on mobile and a table on desktop, Export CSV, Cancel registration and Restore registration, with each registrant's confirmation-email status. Comments can be moderated for active events and completed events with a published recording.",

  // Portal core improvements
  "provider.verification.statusCount": "{status}: {count}",
  "provider.verification.credentialsOnRecord": "Credentials on record: {count} · Requests on record: {requests}",
  "provider.verification.earlierRequests": "Earlier requests ({count})",
  "provider.verification.replaceThis": "Upload replacement",
  "provider.verification.resubmitThis": "Submit again",
  "provider.timeline.attachmentTypeError": "{name} is not supported. Use PNG, JPG, WebP, MP4, WebM, MOV or PDF.",
  "provider.timeline.attachmentEmptyError": "{name} is empty and cannot be attached.",
  "provider.timeline.attachmentSizeError": "{name} is too large. The limit for this file type is {limit} MB.",
  "provider.timeline.attachmentCountError": "You can attach up to {count} {kind}.",
  "provider.timeline.attachmentKind.image": "images",
  "provider.timeline.attachmentKind.video": "videos",
  "provider.timeline.attachmentKind.document": "PDF documents",
  "provider.docs.verification.s4Title": "Read category summaries.",
  "provider.docs.verification.s4Text": "A category with several credentials shows a count per status (for example approved and under review) instead of collapsing them into one status. The upload form lists the credential options from the server's current catalogue for the selected category, so only valid credentials can be chosen.",
  "provider.docs.messages.s5Title": "Follow live updates.",
  "provider.docs.messages.s5Text": "Your own messages align on the right and client replies on the left. Open conversations update live when a new message arrives, unread counters clear when the thread is open, and your own messages show Sent until the other participant reads the thread, then Seen. If the live connection drops the page refreshes periodically. Cohort chats show the sender's name and avatar for other members; one-to-one chats keep the participant header.",
  "provider.docs.timeline.s5Title": "Check attachment rules.",
  "provider.docs.timeline.s5Text": "Updates accept up to 6 PNG/JPG/WebP images (3 MB each), 2 MP4/WebM/MOV videos (15 MB each) and 3 PDF documents (3 MB each). Comments accept up to 4 images (3 MB each), 1 video (15 MB) and 2 PDFs (3 MB each). Invalid or excess files are rejected inline next to the composer before posting. Deleting a comment also removes all nested replies beneath it.",
  // Provider team access and staff invitations
  "provider.nav.team": "Team",
  "provider.common.allTime": "All time",
  "provider.quick.inviteTeamTitle": "Invite team member",
  "provider.quick.inviteTeamText": "Give staff access to services, messages and orders.",
  "provider.quick.viewFinanceTitle": "View finance",
  "provider.quick.viewFinanceText": "See balances, transactions and withdrawal history.",
  "provider.finance.noAccessTitle": "You don't have finance access",
  "provider.finance.noAccessText": "Only the account owner or a team member granted finance access can view balances and transactions.",
  "provider.finance.backToDashboard": "Back to dashboard",
  "provider.finance.readOnlyBadge": "View only",
  "provider.finance.readOnlyNotice": "Finance access is view-only. Payout details, withdrawals and two-factor authentication stay with the account owner.",
  "provider.team.subtitle": "Invite staff to help run this provider account. Financial access is granted separately from operations access.",
  "provider.team.invite": "Invite team member",
  "provider.team.inviteTitle": "Invite a team member",
  "provider.team.inviteSubtitle": "Send a staff invitation for {provider}. The link expires in 7 days.",
  "provider.team.emailLabel": "Work email",
  "provider.team.emailHint": "The invitation is tied to this address. Existing Germany Assist accounts with another role cannot be added.",
  "provider.team.emailPlaceholder": "name@company.com",
  "provider.team.accessLabel": "Access level",
  "provider.team.accessOperationsTitle": "Team member",
  "provider.team.accessOperationsText": "Manage services, timelines, messages, orders and disputes. No access to finance.",
  "provider.team.accessFinanceTitle": "Team member with finance access",
  "provider.team.accessFinanceText": "Everything a team member can do, plus view balances, transactions and withdrawal history.",
  "provider.team.accessOperationsShort": "Team member",
  "provider.team.accessFinanceShort": "Team member · Finance access",
  "provider.team.cancel": "Cancel",
  "provider.team.sendInvite": "Send invitation",
  "provider.team.sending": "Sending…",
  "provider.team.inviteSentTitle": "Invitation sent",
  "provider.team.inviteSentBody": "We sent an invitation to {email}. Access: {access}.",
  "provider.team.inviteSentToast": "Invitation sent to {email}.",
  "provider.team.copyLink": "Copy link",
  "provider.team.linkCopied": "Invitation link copied.",
  "provider.team.copyFailed": "Could not copy the link. Select it and copy it manually.",
  "provider.team.linkFallbackHint": "The email includes this one-time link. You can also copy and share it directly before it expires:",
  "provider.team.oneTimeLink": "One-time invitation link",
  "provider.team.working": "Working…",
  "provider.team.tabMembers": "Members",
  "provider.team.tabInvitations": "Invitations",
  "provider.team.membersHint": "The owner always has full access. Team members can operate the account; finance access is granted separately.",
  "provider.team.invitationsHint": "Pending invitations are emailed immediately. Generating a new link invalidates the previous one.",
  "provider.team.operationsTitle": "Operations access",
  "provider.team.operationsText": "Team members manage services, timelines, messages, orders and disputes. They cannot see financials or owner settings.",
  "provider.team.financeTitle": "Finance access (optional)",
  "provider.team.financeText": "View balances, transactions and withdrawal history. Payout details, withdrawals and two-factor authentication stay with the owner.",
  "provider.team.statsMembers": "Team members: {count}",
  "provider.team.statsPending": "{count} pending",
  "provider.team.ownerBadge": "Owner",
  "provider.team.fullAccessBadge": "Full access",
  "provider.team.operationsBadge": "Operations",
  "provider.team.financeBadge": "Finance access",
  "provider.team.joined": "Joined {date}",
  "provider.team.grantFinance": "Grant finance access",
  "provider.team.revokeFinance": "Remove finance access",
  "provider.team.removeMember": "Remove",
  "provider.team.membersEmptyTitle": "No team members yet",
  "provider.team.membersEmptyText": "Invite staff to help manage services, messages and orders.",
  "provider.team.invitationsEmptyTitle": "No invitations yet",
  "provider.team.invitationsEmptyText": "Invite a staff member to get started.",
  "provider.team.expiresOn": "Expires {date}",
  "provider.team.regenerate": "New link",
  "provider.team.revoke": "Revoke",
  "provider.team.statusPending": "Pending",
  "provider.team.statusAccepted": "Accepted",
  "provider.team.statusRevoked": "Revoked",
  "provider.team.statusExpired": "Expired",
  "provider.team.confirmRegenerateTitle": "Generate a new link for {email}?",
  "provider.team.confirmRegenerateBody": "The previous link stops working immediately. A new invitation email is sent to {email}.",
  "provider.team.confirmRegenerateAction": "Send new link",
  "provider.team.confirmRevokeTitle": "Revoke the invitation for {email}?",
  "provider.team.confirmRevokeBody": "The invitation link stops working immediately.",
  "provider.team.confirmRevokeAction": "Revoke invitation",
  "provider.team.confirmRemoveTitle": "Remove {name}?",
  "provider.team.confirmRemoveBody": "Access stops immediately for {email}. Services, messages, timelines and orders remain with the provider account.",
  "provider.team.confirmRemoveAction": "Remove member",
  "provider.team.confirmKeep": "Keep",
  "provider.team.financeGrantedToast": "Finance access granted to {email}.",
  "provider.team.financeRevokedToast": "Finance access removed from {email}.",
  "provider.team.inviteRevokedToast": "Invitation for {email} revoked.",
  "provider.team.memberRemovedToast": "{name} removed from the team.",
  "provider.team.linkRegeneratedToast": "New invitation link generated for {email}.",
  "provider.team.emailRequired": "Enter an email address.",
  "provider.team.emailInvalid": "Enter a valid email address.",
  "provider.team.loading": "Loading team…",
  "provider.team.loadErrorTitle": "We could not load your team",
  "provider.team.freelancerTitle": "Team is for company and school accounts",
  "provider.team.freelancerText": "Your account is an individual provider. Switch to a company or school account in Profile to invite staff.",
  "provider.team.ownerOnlyTitle": "Only the owner can manage the team",
  "provider.team.ownerOnlyText": "Team invitations and access changes are controlled by the provider owner account.",
  "provider.team.backToDashboard": "Back to dashboard",
  "provider.docs.team.title": "Invite and manage your team",
  "provider.docs.team.summary": "Company and school owners can give staff operations access, with finance access as a separate choice.",
  "provider.docs.team.s1Title": "Check who can invite.",
  "provider.docs.team.s1Text": "Team invitations are available to owners of company and school accounts. Freelancer accounts are solo, and team members cannot open Team.",
  "provider.docs.team.s2Title": "Send an invitation.",
  "provider.docs.team.s2Text": "Select Invite team member, enter the staff email and choose Team member or Team member with finance access. We email a 7-day invitation link; the one-time link is also shown after sending so you can copy it.",
  "provider.docs.team.s3Title": "Let them join and verify.",
  "provider.docs.team.s3Text": "The invitee opens the link, confirms their name and password, and verifies their email. Existing accounts with a different role cannot be added; removed team members can be re-invited with a new link.",
  "provider.docs.team.s4Title": "Manage access and invitations.",
  "provider.docs.team.s4Text": "Grant or remove finance access from the member row. Pending or expired invitations can get a new link (which invalidates the old one) or be revoked. Removing a member stops access immediately; their work stays with the provider.",
  "provider.docs.team.s5Title": "Know what each role can do.",
  "provider.docs.team.s5Text": "Team members manage services, timelines, messages, orders and disputes; sensitive listing actions such as pausing, resuming or deleting a service remain owner-only. Only members with finance access see balances, transactions and withdrawal history; payout details, withdrawals and two-factor authentication stay with the owner. Switching an organisation to a freelancer account is blocked while team members or pending invitations exist.",
  "provider.docs.team.note": "The owner always keeps full access. Only one invitation per email address can be pending, and sending a new invitation to the same email replaces the pending link.",

  // Events unification and lifecycle
  "provider.events.tabEvents": "Events",
  "provider.events.tabPast": "Past sessions",
  "provider.events.scopeLabel": "Show",
  "provider.events.scopeAll": "All hosts",
  "provider.events.scopeOwn": "Your events",
  "provider.events.scopePlatform": "Platform",
  "provider.events.upcomingBadge": "Upcoming",
  "provider.events.soldOut": "Sold out",
  "provider.events.statusConfirmCancelBody": "Cancel {title}? It disappears from public listings and confirmed registrants are notified by email.",
  "provider.events.statusConfirmCompleteBody": "Mark {title} as completed? Registration closes and you can publish the recording afterwards.",
  "provider.events.statusConfirmArchiveBody": "Archive {title}? It becomes read-only.",
  "provider.events.recordingAvailableBadge": "Recording available",
  "provider.events.openJoinLink": "Open join link",
  "provider.events.openRecording": "Open recording",
  "provider.events.viewPublicPage": "View public page",
  "provider.events.titleHint": "{count}/80 characters",
  "provider.events.thumbnailPreview": "Event thumbnail preview",
  "provider.events.endLabel": "End time",
  "provider.eventLibrary.title": "Past sessions",
  "provider.eventLibrary.totalCount": "Sessions: {count}",
  "provider.eventLibrary.searchLabel": "Search past sessions",
  "provider.eventLibrary.searchPlaceholder": "Search by title or topic",
  "provider.eventLibrary.filterStatusLabel": "Recording status",
  "provider.eventLibrary.filterHostLabel": "Host",
  "provider.eventLibrary.filterAll": "All recordings",
  "provider.eventLibrary.filterRecorded": "Recorded",
  "provider.eventLibrary.filterPending": "Pending",
  "provider.eventLibrary.scopeAll": "All hosts",
  "provider.eventLibrary.scopeOwn": "Your events",
  "provider.eventLibrary.scopePlatform": "Platform",
  "provider.eventLibrary.noMatchTitle": "No sessions match these filters",
  "provider.eventLibrary.noMatchText": "Try a different keyword or clear the filters to see all past sessions.",
  "provider.eventLibrary.clearFilters": "Clear filters",
  "provider.eventLibrary.publishedOn": "published {date}",
  "provider.events.registrations.title": "Registrations",
  "provider.events.registrations.exportCsv": "Export CSV",
  "provider.events.registrations.searchLabel": "Search registrations",
  "provider.events.registrations.searchPlaceholder": "Search name, email or profession",
  "provider.events.registrations.statusAll": "All",
  "provider.events.registrations.statusConfirmed": "Confirmed",
  "provider.events.registrations.statusCancelled": "Cancelled",
  "provider.events.registrations.loading": "Loading registrations…",
  "provider.events.registrations.empty": "No registrations yet.",
  "provider.events.registrations.colName": "Name",
  "provider.events.registrations.colEmail": "Email",
  "provider.events.registrations.colProfession": "Profession",
  "provider.events.registrations.colRegistered": "Registered",
  "provider.events.registrations.colStatus": "Status",
  "provider.events.registrations.colAction": "Action",
  "provider.events.registrations.cancelRegistration": "Cancel registration",
  "provider.events.registrations.confirmCancel": "Confirm cancel",
  "provider.events.registrations.cancelling": "Cancelling…",
  "provider.events.registrations.keep": "Keep",
  "provider.events.registrations.cancelledNotice": "Registration cancelled and the seat is free again.",
  "provider.events.registrations.exported": "Registrations exported as CSV.",
  "provider.profile.accountSecurityLink": "Account & security",
  "provider.profile.businessProfileNote": "This is your public business profile. Login email, password and notifications are managed in Settings.",
  "provider.profile.readOnlyRep": "You are signed in as a team representative. Only the owner account can edit this business profile.",
  "provider.profile.verificationBadgesTitle": "Verification & badges",
  "provider.profile.identityVerifiedHint": "Your business identity is verified. Clients see the verified signal on your public profile.",
  "provider.profile.identityNotVerifiedHint": "Complete verification to show clients that your business identity is confirmed.",
  "provider.profile.completeVerification": "Complete verification",
  "provider.profile.openVerificationCentre": "Open verification centre",
  "provider.profile.noBadgesCta": "No qualification badges yet. Add credentials in the verification centre to earn qualification badges.",

  // Approved verification badge note
  "provider.profile.badgesAfterApproval": "Qualification badges are awarded automatically when a matching credential is approved.",
  "provider.profile.badgesHintShort": "Qualification badges follow approved credentials; performance badges are re-evaluated regularly.",
  "provider.profile.badgesLoadError": "Could not load your badges right now.",
  "provider.profile.verificationLoadError": "Could not load your verification categories right now.",
  "provider.profile.servicesLoadError": "Could not load your services count right now.",
  "provider.profile.loadError": "Could not load your profile. Check your connection and try again.",
  "provider.profile.noProviderBody": "We could not find the business profile linked to this account.",
  "provider.profile.noReviews": "No reviews yet",
  "provider.profile.ofTotalListings": "({total} total)",
  "provider.profile.publicUrlLabel": "Public profile link",
  "provider.profile.copyLink": "Copy link",
  "provider.profile.copyPublicLink": "Copy public profile link",
  "provider.profile.ownerChip": "Owner",
  "provider.profile.repChip": "Team representative",
  "provider.profile.addBio": "Add bio",
  "provider.profile.setupTitle": "Profile setup",
  "provider.profile.setupCount": "{done} of {total} complete",
  "provider.profile.setupProgress": "Profile setup progress",
  "provider.profile.setupComplete": "Profile complete",
  "provider.profile.setupCompleteHint": "Every required part of your business profile is in place.",
  "provider.profile.loginEmailVerified": "Login email verified",
  "provider.profile.businessIdentityVerified": "Business identity verified",
  "provider.profile.openSettings": "Open settings",
  "provider.profile.createService": "Create a service",
  "provider.profile.phoneHint": "Include your country code, for example +49 30 1234567.",
  "provider.profile.phoneInvalid": "Enter a valid phone number, for example +49 30 1234567.",
  "provider.profile.sectionPublic": "Public profile",
  "provider.profile.sectionContactLegal": "Contact & legal",
  "provider.profile.legalPrivateHint": "Legal entity fields stay private. They are never shown on your public profile.",
  "provider.profile.discardChanges": "Discard your unsaved profile changes?",
  "provider.profile.discardConfirm": "Discard changes",
  "provider.profile.keepEditing": "Keep editing",
  "provider.profile.updateError": "Could not update your profile. Try again.",
  "provider.profile.saving": "Saving…",
  "provider.disputes.reopenedBadge": "Reopened",
  "provider.disputes.responseDeadline": "Response deadline: {date}",
  "provider.orderDetail.responseDeadline": "Response deadline",
  "provider.orders.cancelReasonRequired": "Add a short reason so the client knows why the order was cancelled.",
  "provider.orders.disputeBlocksCancel": "This order has an open dispute. Wait for the dispute decision before cancelling.",
  "provider.orders.cancelReasonLabel": "Reason (required)",
  "provider.orders.cancelReasonHint": "Shared with the client and recorded on the order.",
  "provider.finance.withdrawReason": "Minimum withdrawal \u20ac50 \u2014 {remaining} to go",
  "provider.finance.withdrawReasonNoBalance": "No available balance to withdraw yet.",
  "provider.finance.withdrawReasonPayout": "Add a payout account in Payment & billing under Settings first.",
  "provider.finance.withdrawReasonLoading": "Loading payout details\u2026",
  "provider.finance.withdrawReasonSummaryError": "Available balance could not load.",
  "provider.finance.withdrawReasonSettingsError": "Payout settings could not load.",
  "provider.finance.withdrawGuide": "Withdrawal rules",
  "provider.orders.moreActions": "More actions",
  "provider.orders.sortLabel": "Sort orders",
  "provider.orders.sortNewest": "Newest first",
  "provider.orders.sortOldest": "Oldest first",
  "provider.orders.sortAmountHigh": "Amount: high to low",
  "provider.orders.sortAmountLow": "Amount: low to high",
  "provider.notifications.markAllDone": "Notifications marked as read.",
  "provider.notifications.allReadUndone": "Unread notifications restored.",
  "provider.notifications.markAllUndo": "Undo",
  "provider.events.validation.title": "Enter a title between 3 and 80 characters.",
  "provider.events.validation.description": "Description must be between 100 and 2000 characters.",
  "provider.events.validation.date": "Choose the event date.",
  "provider.events.validation.datePast": "Choose today or a future date for a new event.",
  "provider.events.validation.startTime": "Choose the start time.",
  "provider.events.validation.deadline": "Choose the registration deadline.",
  "provider.events.validation.deadlineAfterDate": "The deadline must be on or before the event date.",
  "provider.events.validation.link": "Enter a valid event link (https://…).",
  "provider.events.validation.thumbnail": "Upload a JPG, PNG or WebP image (max 5 MB).",
  "provider.events.validation.recording": "Recording link must be a valid http:// or https:// URL.",
  "provider.events.endedNeedsCompletion": "Ended — needs completion",
  "provider.events.recordingPendingBadge": "Recording pending",
  "provider.events.endedNeedsCompletionCue": "This session has ended. Mark it completed to close registration and publish the recording.",
  "provider.events.recordingPendingPlatform": "Recording pending — managed by Germany Assist.",
  "provider.events.recordingUrlPlaceholder": "https://zoom.us/rec/... or https://drive.google.com/...",
  "provider.events.recordingUrlInvalid": "Enter a valid URL starting with http:// or https://",
  "provider.events.recordingProviderDetected": "Detected: {provider}",
  "provider.events.recordingSharingHint": "Make sure the link's sharing permissions allow anyone with the link to view it.",
  "provider.events.copyRecordingLink": "Copy recording link",
  "provider.events.saveRecording": "Publish recording",
  "provider.events.savingRecording": "Saving…",
  "provider.events.cancelRecording": "Cancel",
  "provider.events.addRecordingQuickAction": "Add recording",
  "provider.events.recordingSaved": "Recording link saved.",
  "provider.events.recordingRemoved": "Recording link removed.",
  "provider.events.recordingSection": "Recording",
  "provider.events.sendRecordingReminder": "Send reminder",
  "provider.events.recordingReminderSent": "Reminder email sent to the event creator.",
  "provider.events.managedByPlatform": "Managed by Germany Assist",
  "provider.events.searchLabel": "Search",
  "provider.events.searchPlaceholder": "Search by title, description or host",
  "provider.events.statusLabel": "Status",
  "provider.events.viewLabel": "View",
  "provider.events.eventGuide": "Event guide",
  "provider.events.detail.tabsLabel": "Event details",
  "provider.events.detail.overview": "Overview",
  "provider.events.detail.registrations": "Registrations",
  "provider.events.detail.comments": "Comments",
  "provider.events.registrations.restoreRegistration": "Restore registration",
  "provider.events.registrations.confirmRestore": "Confirm restore",
  "provider.events.registrations.restoring": "Restoring…",
  "provider.events.registrations.restoreConfirm": "Restore {name}'s seat? The seat is reserved again and capacity updates.",
  "provider.events.registrations.restoredNotice": "Registration restored and the seat is reserved again.",
  "provider.events.registrations.confirmationSent": "Confirmation sent {date}",
  "provider.events.registrations.confirmationPending": "Confirmation pending",
  "provider.events.registrations.reminder24Sent": "Reminder 24h sent {date}",
  "provider.events.registrations.reminder1Sent": "Reminder 1h sent {date}",
  "provider.events.registrations.tableCaption": "Event registrations",
  "provider.events.registrations.statusFilterLabel": "Registration status",
  "provider.docs.events.s5Title": "Restore a cancelled registration.",
  "provider.docs.events.s5Text": "In Details → Registrations, filter to Cancelled, select Restore registration and confirm. The seat is reserved again and capacity updates; if the event is full the restore is rejected with an error. Restore is hidden on cancelled and archived events. Export CSV uses the current search and status filters.",
  "provider.docs.events.s6Title": "Copy links, duplicate events and mail status.",
  "provider.docs.events.s6Text":
    "The More actions menu on each card offers Copy event link for publicly visible sessions and Create similar, which opens the create form pre-filled from an existing event (a recording is never copied). Cards show a fill-rate bar under the seats taken. In Details → Registrations, each row shows the confirmation email status plus any 24-hour or 1-hour reminder that was sent. Confirmed registrants join from their dashboard or the public event page from 24 hours before the start — the join link is never shown publicly.",
  "provider.docs.events.s7Title": "Publish the recording after the session.",
  "provider.docs.events.s7Text":
    "Every session is recorded, so a completed event without a recording URL shows a Recording pending badge. Select Add recording on the card or open Details → Recording to paste the recording URL — Edit works too. The link must be a valid http:// or https:// URL; the platform detects the host (Zoom, Google Drive, YouTube, Vimeo, Dropbox or other) and shows it as a chip next to the link, and Copy recording link copies the URL. Before publishing, check that the link's sharing permissions allow anyone with the link to view it. Publishing emails confirmed registrants and posts an in-app notification; attendees see the recording on the public event page and in Past sessions. If the recording is still missing, the platform emails you a reminder 24 hours after the event ends and a final reminder after 72 hours, mirrored in your notifications; after that admins are notified.",
  "provider.events.titlePlaceholder": "e.g. How to apply for a German student visa",
  "provider.events.descriptionPlaceholder": "Agenda, target audience and outcome",
  "provider.events.notesHint": "{count}/500 characters",
  "provider.events.notesPlaceholder": "Anything attendees should prepare",
  "provider.events.form.sectionBasics": "Basics",
  "provider.events.form.sectionSchedule": "Schedule",
  "provider.events.form.sectionJoin": "Join link & notes",
  "provider.events.form.sectionRecording": "Recording",
  "provider.events.moreActions": "More actions",
  "provider.events.copyLink": "Copy event link",
  "provider.events.linkCopied": "Event link copied",
  "provider.events.linkCopyFailed": "Could not copy the link",
  "provider.events.duplicate": "Create similar",
  "provider.events.filterGroupAria": "Filter: {label}",
  "provider.events.filterAria": "Filter events",
  "provider.settings.passwordCurrentRequired": "Enter your current password.",
  "provider.settings.passwordNewRequired": "Enter a new password.",
  "provider.settings.passwordRequirements": "Use at least 8 characters with uppercase and lowercase letters, a number and a special character.",
  "provider.verification.approvedSummary": "This verification is approved and on record. There is nothing to resubmit.",
  "provider.verification.noFurtherTypes": "All available verification types are approved or under review.",
  "provider.verification.uploadCta": "Choose PDF, JPG or PNG files",
  "provider.verification.uploadDropHint": "Up to 10 files \u00b7 maximum 5 MB each",
  "provider.verification.submitAnother": "Submit another document",
  "provider.verification.requestTitle": "Verification status",
  "provider.orders.filterAria": "Filter orders",
  "provider.myServices.filterAria": "Filter services",
  "provider.workspace.filterAria": "Filter participants",

  // Provider onboarding
  "provider.onboarding.title": "Getting started",
  "provider.onboarding.subtitle":
    "Five steps from sign-up to your first live service. Progress is based on your account, verification and listings.",
  "provider.onboarding.cardTitle": "Get your services live",
  "provider.onboarding.eyebrow": "Provider setup",
  "provider.onboarding.progress": "{done} of {total} complete",
  "provider.onboarding.progressAria": "Setup progress",
  "provider.onboarding.nextStep": "Next step",
  "provider.onboarding.viewGuide": "View setup guide",
  "provider.onboarding.dismiss": "Hide for now",
  "provider.onboarding.dismissAria": "Hide setup guide from dashboard",
  "provider.onboarding.openGuide": "Open setup guide",
  "provider.onboarding.viewStatus": "View status",
  "provider.onboarding.loading": "Loading your setup progress…",
  "provider.onboarding.errorTitle": "Could not load your setup progress",
  "provider.onboarding.errorBody": "Check your connection and try again.",
  "provider.onboarding.allWaiting":
    "Everything is submitted. We'll update this page as reviews finish.",
  "provider.onboarding.completeTitle": "Your first service is live",
  "provider.onboarding.completeBody":
    "You can keep managing listings, orders and payouts from the dashboard.",
  "provider.onboarding.optionalTitle": "Before your first payout",
  "provider.onboarding.optionalHint":
    "Recommended, not required to finish setup.",
  "provider.onboarding.optional.recommended": "Recommended",
  "provider.onboarding.status.done": "Done",
  "provider.onboarding.status.todo": "To do",
  "provider.onboarding.status.waiting": "Under review",
  "provider.onboarding.status.actionNeeded": "Action needed",
  "provider.onboarding.status.locked": "Not available yet",
  "provider.onboarding.reviewerNote": "Reviewer note: {note}",
  "provider.onboarding.email.title": "Confirm your email",
  "provider.onboarding.email.why":
    "We send order updates, verification decisions and payout notices to {email}.",
  "provider.onboarding.email.cta": "Resend verification email",
  "provider.onboarding.email.sending": "Sending…",
  "provider.onboarding.email.sent":
    "If {email} still needs verification, a new email is on its way.",
  "provider.onboarding.email.cooldown": "Resend in {time}",
  "provider.onboarding.email.error":
    "Could not send a new verification email. Try again.",
  "provider.onboarding.profile.title": "Complete your public profile",
  "provider.onboarding.profile.why":
    "Add a photo and a short bio (10–600 characters) so clients know who they are booking.",
  "provider.onboarding.profile.cta": "Edit profile",
  "provider.onboarding.identity.title": "Verify your identity",
  "provider.onboarding.identity.whyCompany":
    "Upload an ID document and business registration. Company accounts cannot create services until identity verification is approved.",
  "provider.onboarding.identity.whyFreelancer":
    "Upload an ID document. Your identity must be approved before a category credential can be approved.",
  "provider.onboarding.identity.cta": "Open verification centre",
  "provider.onboarding.identity.waiting":
    "Your identity documents are under review.",
  "provider.onboarding.identity.actionRequested":
    "A reviewer asked for a new document.",
  "provider.onboarding.identity.rejected":
    "Identity verification was declined. Check the reviewer note and submit again.",
  "provider.onboarding.identity.done": "Identity verified",
  "provider.onboarding.category.title": "Verify a category credential",
  "provider.onboarding.category.why":
    "Each category has accepted credentials and badges. Only an approved category can be listed.",
  "provider.onboarding.category.cta": "Submit a category credential",
  "provider.onboarding.category.waiting":
    "Your category credential is under review.",
  "provider.onboarding.category.waitingIdentity":
    "Your credential will be reviewed after your identity is approved.",
  "provider.onboarding.category.actionRequested":
    "A reviewer asked for a new document.",
  "provider.onboarding.category.rejected":
    "Category verification was declined. Check the reviewer note and submit again.",
  "provider.onboarding.category.done": "Category approved",
  "provider.onboarding.service.title": "Publish your first service",
  "provider.onboarding.service.why":
    "Describe what you offer, set your price and submit it for review.",
  "provider.onboarding.service.cta": "Create a service",
  "provider.onboarding.service.draftCta": "Finish your draft service",
  "provider.onboarding.service.waiting": "Your service is under review.",
  "provider.onboarding.service.rejected":
    "Your service needs changes before it can go live.",
  "provider.onboarding.service.rejectedCta": "Open my services",
  "provider.onboarding.service.locked":
    "Available after your identity and category are approved.",
  "provider.onboarding.service.done": "Your first service is live",
  "provider.onboarding.service.error":
    "We could not load your services. Check your connection and try again.",
  "provider.onboarding.how.title": "How verification works",
  "provider.onboarding.how.step1Title": "Submit documents",
  "provider.onboarding.how.step1Text":
    "Use the verification centre to upload identity and category documents as PDF, JPG or PNG, up to 5 MB each.",
  "provider.onboarding.how.step2Title": "Manual review",
  "provider.onboarding.how.step2Text":
    "A reviewer checks each request. The verification centre shows the current status and any reviewer note.",
  "provider.onboarding.how.step3Title": "Order of approval",
  "provider.onboarding.how.step3Text":
    "Your identity is approved before a category credential. You can submit both in the same visit, and only approved categories can be listed.",
  "provider.onboarding.payout.title": "Add payout details",
  "provider.onboarding.payout.why":
    "Save the bank account for payouts. Withdrawals are paid by manual bank transfer once your available balance reaches €50.",
  "provider.onboarding.payout.cta": "Open payment & billing",
  "provider.onboarding.security.title": "Turn on two-factor authentication",
  "provider.onboarding.security.why":
    "Adds a six-digit code from your authenticator app when you sign in.",
  "provider.onboarding.security.cta": "Open settings",
  "provider.onboarding.team.title": "Invite your team",
  "provider.onboarding.team.why":
    "Add staff who can manage services, orders and messages for your organisation.",
  "provider.onboarding.team.cta": "Open team",
  "provider.onboarding.rep.title": "Setup is managed by the account owner",
  "provider.onboarding.rep.body":
    "You are signed in as a team representative. The owner account completes profile, verification and payout setup.",
  "provider.onboarding.rep.cta": "Back to dashboard",
  "provider.onboarding.blocked.title":
    "Verify a category before creating a service",
  "provider.onboarding.blocked.identity":
    "Identity verification must be approved before services can be created.",
  "provider.onboarding.blocked.categoryTodo":
    "You need an approved identity and a verified category credential before a service can be listed.",
  "provider.onboarding.blocked.categoryPending":
    "Your verification is under review. You can create a service once your identity and category are approved.",
  "provider.onboarding.blocked.categoryAction":
    "A reviewer needs an update on your verification. Check the verification centre before creating a service.",
  "provider.onboarding.blocked.openVerification": "Open verification centre",
  "provider.onboarding.blocked.backToServices": "Back to services",

  // Provider type change requests (freelancer → company/school)
  "provider.typeRequest.button": "Request company account",
  "provider.typeRequest.viewRequest": "View request status",
  "provider.typeRequest.lockedHint":
    "Locked while you are a freelancer. Company and school accounts require a verified request.",
  "provider.typeRequest.editNoticeTitle":
    "Company or school account requires verification",
  "provider.typeRequest.editNoticeBody":
    "Changing from a freelancer account to a company or school account has legal and tax implications. Submit a request with your legal details and supporting documents — an admin reviews it before the change takes effect.",
  "provider.typeRequest.editNoticePending":
    "Your request submitted on {date} is waiting for admin review. You will see the decision here.",
  "provider.typeRequest.gateError":
    "Freelancer accounts cannot change the account type directly. Use the account type request so an admin can review your documents.",
  "provider.typeRequest.title": "Request company or school account",
  "provider.typeRequest.subtitle":
    "Tell us about the registered entity and attach supporting documents. An admin reviews the request before your account type changes.",
  "provider.typeRequest.loadingStatus": "Checking your request status…",
  "provider.typeRequest.loadError":
    "We could not load your request status. You can still submit a new request.",
  "provider.typeRequest.statusPendingTitle": "Request pending review",
  "provider.typeRequest.statusPendingBody":
    "Submitted on {date}. An admin will review your documents and legal details.",
  "provider.typeRequest.statusApprovedTitle": "Request approved",
  "provider.typeRequest.statusApprovedBody":
    "Your account type has been changed. Refresh the page if your profile still shows the old type.",
  "provider.typeRequest.statusRejectedTitle": "Request rejected",
  "provider.typeRequest.rejectionReasonLabel": "Reason from the reviewer",
  "provider.typeRequest.resubmitHint":
    "You can submit a new request with updated details below.",
  "provider.typeRequest.successTitle": "Request submitted",
  "provider.typeRequest.successBody":
    "An admin will review your documents and legal details. You can follow the status here in your profile editor.",
  "provider.typeRequest.submitError":
    "Could not submit the request. Check your entries and try again.",
  "provider.typeRequest.typeLabel": "Account type you are requesting",
  "provider.typeRequest.registrationNumberHint":
    "Handelsregisternummer — required for a company account.",
  "provider.typeRequest.vatIdHint":
    "Required for a company account, for example DE123456789.",
  "provider.typeRequest.legalNameRequired":
    "Enter the registered legal name.",
  "provider.typeRequest.legalAddressRequired":
    "Enter the registered address.",
  "provider.typeRequest.registrationNumberRequired":
    "The registration number is required for a company account.",
  "provider.typeRequest.vatIdRequired":
    "The VAT ID is required for a company account.",
  "provider.typeRequest.notesLabel": "Notes for the reviewer (optional)",
  "provider.typeRequest.notesHint":
    "Anything that helps the review, for example a document you will send later. Do not include passwords or payment data.",
  "provider.typeRequest.documentsLabel": "Supporting documents",
  "provider.typeRequest.documentsHint":
    "PDF, JPG or PNG, up to 5 MB each, at most 5 files. Attach at least one document, for example the registration certificate.",
  "provider.typeRequest.addDocuments": "Add documents",
  "provider.typeRequest.removeDocument": "Remove {name}",
  "provider.typeRequest.documentsRequired":
    "Attach at least one supporting document.",
  "provider.typeRequest.fileTooLarge": "Each file must be 5 MB or smaller.",
  "provider.typeRequest.submit": "Submit request",
  "provider.typeRequest.submitting": "Submitting…",

  // Provider guide: account type change section
  "provider.docs.typeRequest.title": "Changing your account type",
  "provider.docs.typeRequest.summary":
    "How freelancer accounts request a company or school account.",
  "provider.docs.typeRequest.s1Title": "Open the profile editor",
  "provider.docs.typeRequest.s1Text":
    "In your profile, open the editor. The provider type field is locked while your account is a freelancer account.",
  "provider.docs.typeRequest.s2Title": "Submit the request",
  "provider.docs.typeRequest.s2Text":
    "Choose Request company account, fill in the legal name, registration number, VAT ID and address, attach at least one supporting document and send the request.",
  "provider.docs.typeRequest.s3Title": "Wait for the review",
  "provider.docs.typeRequest.s3Text":
    "An admin reviews the documents. You can follow the status in the same dialog; if the request is rejected you will see the reason and can submit again. Approving changes your account type automatically.",
  "provider.docs.typeRequest.note":
    "Company and school accounts can switch between those two types directly in the profile editor. Switching back to a freelancer account requires removing all team members and pending invitations first.",
};

export default messages;
