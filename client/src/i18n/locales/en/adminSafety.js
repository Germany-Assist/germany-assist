const messages = {
  "admin.safety.title": "Trust & Safety",
  "admin.safety.tabs.signals": "Signal feed",
  "admin.safety.tabs.risk": "Risk dashboard",
  "admin.safety.tabs.providers": "Provider risk",
  "admin.safety.tabs.rules": "Alert rules",

  "admin.safety.common.loading": "Loading trust & safety data…",
  "admin.safety.common.riskScore": "Risk score",

  "admin.safety.signalType.contact_share": "Contact info shared",
  "admin.safety.signalType.payment_steering": "Payment steering language",
  "admin.safety.signalType.cancellation_after_chat": "Cancellation after chat",
  "admin.safety.signalType.review_burst": "Review burst",
  "admin.safety.signalType.velocity_anomaly": "Velocity anomaly",
  "admin.safety.signalType.multi_account": "Possible multi-accounting",
  "admin.safety.signalType.chargeback_spike": "Chargeback activity",
  "admin.safety.signalType.self_dealing": "Possible self-dealing",

  "admin.safety.severity.low": "Low",
  "admin.safety.severity.medium": "Medium",
  "admin.safety.severity.high": "High",
  "admin.safety.severity.critical": "Critical",

  "admin.safety.status.open": "Open",
  "admin.safety.status.reviewing": "Reviewing",
  "admin.safety.status.dismissed": "Dismissed",
  "admin.safety.status.confirmed": "Confirmed",
  "admin.safety.status.escalated": "Escalated",

  "admin.safety.actions.review": "Review",
  "admin.safety.actions.confirm": "Confirm",
  "admin.safety.actions.escalate": "Escalate",
  "admin.safety.actions.dismiss": "Dismiss",

  "admin.safety.signals.title": "Signal feed",
  "admin.safety.signals.subtitle":
    "Every detected suspicious-activity signal, newest first. Signals store references and computed metadata only — never message content.",
  "admin.safety.signals.filterType": "Signal type",
  "admin.safety.signals.filterSeverity": "Severity",
  "admin.safety.signals.filterStatus": "Status",
  "admin.safety.signals.clearFilters": "Clear filters",
  "admin.safety.signals.emptyTitle": "No signals match these filters",
  "admin.safety.signals.emptyDescription":
    "New signals appear here automatically as detection runs. Clear the filters to see everything.",
  "admin.safety.signals.entityLine": "{entityType} #{entityId}",
  "admin.safety.signals.kindLine": "Category: {kind}",
  "admin.safety.signals.statusUpdated": "Signal status updated.",
  "admin.safety.signals.actionError": "The signal could not be updated.",
  "admin.safety.signals.paginationLabel": "Signal pages",

  "admin.safety.risk.title": "Risk dashboard",
  "admin.safety.risk.subtitle":
    "Aggregated risk across providers and users, recomputed every 6 hours from active signals.",
  "admin.safety.risk.openSignals": "Open signals",
  "admin.safety.risk.openSignalsHint": "Waiting for admin review",
  "admin.safety.risk.flaggedProviders": "Flagged providers",
  "admin.safety.risk.flaggedProvidersHint": "With an active risk score",
  "admin.safety.risk.flaggedUsers": "Flagged users",
  "admin.safety.risk.flaggedUsersHint": "With an active risk score",
  "admin.safety.risk.signals30d": "Signals (30 days)",
  "admin.safety.risk.signals30dHint": "All severities, all statuses",
  "admin.safety.risk.topProviders": "Top risky providers",
  "admin.safety.risk.topProvidersHint": "Select a provider to open its risk profile.",
  "admin.safety.risk.noFlaggedProviders": "No providers currently carry a risk score.",
  "admin.safety.risk.topUsers": "Top risky users",
  "admin.safety.risk.topUsersHint": "Accounts with the highest active signal weight.",
  "admin.safety.risk.noFlaggedUsers": "No users currently carry a risk score.",
  "admin.safety.risk.providerFallback": "Provider #{id}",
  "admin.safety.risk.userFallback": "User #{id}",
  "admin.safety.risk.signalCount": "{count} active signals",
  "admin.safety.risk.volumeTrend": "Signal volume (30 days)",
  "admin.safety.risk.volumeTrendHint": "Signals detected per day.",
  "admin.safety.risk.noTrendData": "No signal data in this period yet.",
  "admin.safety.risk.typeDistribution": "Signal types (30 days)",
  "admin.safety.risk.typeDistributionHint": "How often each signal type fired.",
  "admin.safety.risk.cancellationLeaderboard": "Cancellation rate leaderboard",
  "admin.safety.risk.cancellationLeaderboardHint":
    "Providers with at least 5 orders in the last 30 days, highest cancellation rate first.",
  "admin.safety.risk.noCancellationData": "No provider meets the minimum order count yet.",
  "admin.safety.risk.cancellationRateLine": "{rate}% ({cancelled} of {total})",
  "admin.safety.risk.reviewVelocity": "Review velocity (24 hours)",
  "admin.safety.risk.reviewVelocityHint":
    "Providers with the most reviews in the last 24 hours.",
  "admin.safety.risk.noReviewVelocityData": "No reviews in the last 24 hours.",
  "admin.safety.risk.reviewsIn24h": "{count} reviews",
  "admin.safety.risk.enforcementNote":
    "Detection never suspends or warns anyone automatically — enforcement stays a manual decision in",
  "admin.safety.risk.enforcementLink": "provider management",

  "admin.safety.provider.title": "Provider risk profile",
  "admin.safety.provider.subtitle":
    "Deep dive into one provider: composite risk score, cancellation behaviour, review velocity and linked accounts.",
  "admin.safety.provider.searchLabel": "Provider ID",
  "admin.safety.provider.searchPlaceholder": "e.g. 42",
  "admin.safety.provider.searchAction": "Open profile",
  "admin.safety.provider.emptyTitle": "Search for a provider",
  "admin.safety.provider.emptyDescription":
    "Enter a provider ID, or pick one from the risk dashboard.",
  "admin.safety.provider.notFoundTitle": "Provider not found",
  "admin.safety.provider.unnamed": "Unnamed provider",
  "admin.safety.provider.verified": "Verified",
  "admin.safety.provider.manageLink": "Manage provider",
  "admin.safety.provider.compositeScore": "Composite risk score",
  "admin.safety.provider.scoreComputedAt":
    "{count} active signals · computed {date}",
  "admin.safety.provider.noRiskScore":
    "No active risk score — the next recomputation runs within 6 hours.",
  "admin.safety.provider.cancellationTitle": "Cancellation rate (30 days)",
  "admin.safety.provider.cancellationHint":
    "Compared against the platform-wide average for the same period.",
  "admin.safety.provider.cancellationProvider": "This provider",
  "admin.safety.provider.cancellationPlatform": "Platform average",
  "admin.safety.provider.cancellationCounts":
    "{cancelled} cancelled of {total} orders · {providerCancelled} cancelled by the provider",
  "admin.safety.provider.reviewVelocityTitle": "Review velocity (14 days)",
  "admin.safety.provider.reviewVelocityHint": "Reviews per day across all services.",
  "admin.safety.provider.noReviewVelocity": "No reviews in the last 14 days.",
  "admin.safety.provider.chatCancellationsTitle": "Chat-to-cancellation correlation",
  "admin.safety.provider.chatCancellationsHint":
    "Orders cancelled shortly after chat activity on the same order.",
  "admin.safety.provider.noChatCancellations":
    "No post-chat cancellations recorded for this provider.",
  "admin.safety.provider.chatCancellationLine":
    "Order #{orderId} · {hours}h after last message",
  "admin.safety.provider.linkedAccountsTitle": "Linked accounts",
  "admin.safety.provider.linkedAccountsHint":
    "Accounts that shared a browser identifier with this provider's team.",
  "admin.safety.provider.noLinkedAccounts": "No linked accounts detected.",
  "admin.safety.provider.linkedAccountLine":
    "User #{userId} · {count} accounts on the shared identifier",
  "admin.safety.provider.signalsTitle": "Recent signals",
  "admin.safety.provider.signalsHint":
    "Signals targeting this provider directly or through its orders.",
  "admin.safety.provider.noSignals": "No signals recorded for this provider.",

  "admin.safety.rules.title": "Alert rules",
  "admin.safety.rules.subtitle":
    "Tune detection thresholds without a code change. Changes apply to the next scheduled run.",
  "admin.safety.rules.emptyTitle": "No alert rules configured.",
  "admin.safety.rules.enabled": "Enabled",
  "admin.safety.rules.disabled": "Disabled",
  "admin.safety.rules.enabledToggle": "Enabled",
  "admin.safety.rules.thresholdLabel": "Threshold",
  "admin.safety.rules.thresholdHint.cancellation_rate":
    "Percent of orders cancelled inside the window.",
  "admin.safety.rules.thresholdHint.post_chat_cancellation_window":
    "Hours between the last chat message and the cancellation.",
  "admin.safety.rules.thresholdHint.review_burst":
    "Reviews for one provider inside the window.",
  "admin.safety.rules.thresholdHint.signup_to_purchase_velocity":
    "Hours between account creation and first order.",
  "admin.safety.rules.thresholdHint.signup_to_review_velocity":
    "Hours between account creation and first review.",
  "admin.safety.rules.thresholdHint.chargeback_threshold":
    "Chargebacks for one provider inside the window.",
  "admin.safety.rules.windowLabel": "Window (hours)",
  "admin.safety.rules.windowHint": "Lookback period for this rule.",
  "admin.safety.rules.channelsLabel": "Notify via",
  "admin.safety.rules.channelInApp": "In-app",
  "admin.safety.rules.channelEmail": "Email",
  "admin.safety.rules.save": "Save rule",
  "admin.safety.rules.saved": "Rule “{label}” saved.",
  "admin.safety.rules.saveError": "The rule could not be saved.",
};

export default messages;
