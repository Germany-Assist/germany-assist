import User from "./models/user.js";
import ServiceProvider from "./models/service_provider.js";
import Service from "./models/service.js";
import Asset from "./models/assets.js";
import Review from "./models/review.js";
import Coupon from "./models/coupon.js";
import Chat from "./models/chat.js";
import Call from "./models/call.js";
import CallRecording from "./models/callRecording.js";
import Permission from "./models/permission.js";
import UserPermission from "./models/user_permission.js";
import UserRole from "./models/user_role.js";
import Category from "./models/category.js";
import Order from "./models/order.js";
import StripeEvent from "./models/stripe_event.js";
import Favorite from "./models/favorite.js";
import Timeline from "./models/timeline.js";
import Post from "./models/post.js";
import Comment from "./models/comment.js";
import AssetTypes from "./models/assetTypes.js";
import Subscriber from "./models/subscriber.js";
import Event from "./models/event.js";
import Notification from "./models/notification.js";
import { sequelize } from "../configs/database.js";
import Token from "./models/tokens.js";
import Variant from "./models/variants.js";
import Payout from "./models/payouts.js";
import { Op } from "sequelize";
import Dispute from "./models/dispute.js";
import AuditLog from "./models/auditLog.js";
import Subcategory from "./models/subcategory.js";

import VerificationRequest from "./models/verificationRequest.js";
import ProviderEvent from "./models/providerEvent.js";
import EventRegistration from "./models/eventRegistration.js";
import ProviderTeamInvite from "./models/providerTeamInvite.js";
import Withdrawal from "./models/withdrawal.js";
import ProviderSetting from "./models/providerSetting.js";
import UserTwoFactorSetting from "./models/userTwoFactorSetting.js";
import UserProfile from "./models/userProfile.js";
import PostAsset from "./models/post_asset.js";
import CommentAsset from "./models/comment_asset.js";
import ServiceAsset from "./models/service_asset.js";
import UserAsset from "./models/user_asset.js";
import VerificationRequestAsset from "./models/verification_request_asset.js";
import AnalyticsEvent from "./models/analyticsEvent.js";
import AnalyticsSession from "./models/analyticsSession.js";
import AnalyticsDailyMetric from "./models/analyticsDailyMetric.js";
import AnalyticsConsent from "./models/analyticsConsent.js";
import PathProgress from "./models/pathProgress.js";
import LedgerEntry from "./models/ledgerEntry.js";
import CreditReservation from "./models/creditReservation.js";
import Invoice from "./models/invoice.js";
import Badge from "./models/badge.js";
import ProviderBadge from "./models/providerBadge.js";
import SupportReport from "./models/supportReport.model.js";
import AccountDeletionRequest from "./models/accountDeletionRequest.js";
import ProviderTypeRequest from "./models/providerTypeRequest.js";
import AffiliateProfile from "./models/affiliateProfile.js";
import AffiliateCommission from "./models/affiliateCommission.js";
import AffiliatePayoutBatch from "./models/affiliatePayoutBatch.js";
import AffiliateInvite from "./models/affiliateInvite.js";
import EmployerProfile from "./models/employerProfile.js";
import EmployerInvite from "./models/employerInvite.js";
import JobPost from "./models/jobPost.js";
import Introduction from "./models/introduction.js";
import SafetySignal from "./models/safetySignal.js";
import SafetyAlertRule from "./models/safetyAlertRule.js";
import SafetyRiskScore from "./models/safetyRiskScore.js";
export const defineConstrains = () => {
  if (sequelize.associationsDefined) return;
  sequelize.associationsDefined = true;
  //VerificationRequest
  ServiceProvider.hasMany(VerificationRequest, {
    foreignKey: "serviceProviderId",
  });
  VerificationRequest.belongsTo(ServiceProvider, {
    foreignKey: "serviceProviderId",
  });
  VerificationRequest.belongsTo(User, { foreignKey: "userId" });
  User.hasMany(VerificationRequest, { foreignKey: "userId" });

  Payout.belongsTo(Order, { foreignKey: "orderId" });

  Order.belongsTo(ServiceProvider, { foreignKey: "serviceProviderId" });
  Order.hasOne(Payout, { foreignKey: "orderId" });
  //variants

  //token
  Token.belongsTo(User, { foreignKey: "userId" });

  //userProfile
  UserProfile.belongsTo(User, { foreignKey: "userId" });

  //comment
  Comment.belongsTo(Post, {
    foreignKey: "postId",
    constraints: true,
  });
  Comment.belongsTo(Comment, {
    as: "parent",
    foreignKey: "parentId",
    constraints: true,
  });
  Comment.belongsTo(User, {
    foreignKey: "userId",
    constraints: true,
    as: "user",
  });
  Comment.hasMany(Comment, {
    as: "replies",
    foreignKey: "parentId",
    constraints: true,
  });
  //post
  Post.belongsTo(Timeline, { foreignKey: "timelineId" });
  Post.hasMany(Comment, {
    foreignKey: "postId",
    constraints: false,
  });
  Post.hasMany(Asset, {
    foreignKey: "postId",
  });

  Variant.belongsTo(Service, { foreignKey: "serviceId" });
  Variant.hasMany(Order, {
    foreignKey: "relatedId",
    constraints: false,
    as: "orders",
    scope: { relatedType: "oneTime" },
  });

  Timeline.hasMany(Order, {
    foreignKey: "relatedId",
    constraints: false,
    as: "orders",
    scope: { relatedType: "timeline" },
  });
  Timeline.belongsTo(Service, { foreignKey: "serviceId" });
  Timeline.hasMany(Post, { foreignKey: "timelineId" });
  //order
  Order.belongsTo(User, { foreignKey: "userId" });
  Order.belongsTo(Service, { foreignKey: "serviceId" });

  Order.belongsTo(Timeline, {
    foreignKey: "relatedId",
    constraints: false,
    as: "timeline",
    on: {
      id: { [Op.col]: "Order.relatedId" },
      "$Order.relatedType$": "timeline",
    },
  });

  Order.belongsTo(Variant, {
    foreignKey: "relatedId",
    constraints: false,
    as: "variant",
    on: {
      id: { [Op.col]: "Order.relatedId" },
      "$Order.relatedType$": "oneTime",
    },
  });

  Dispute.belongsTo(Order, { foreignKey: "orderId" });
  Dispute.belongsTo(ServiceProvider, { foreignKey: "serviceProviderId" });
  Dispute.belongsTo(User, { foreignKey: "userId" });
  Order.hasOne(Dispute, { foreignKey: "orderId" });
  //user
  User.hasMany(Order, { foreignKey: "userId" });
  User.hasMany(Service, { foreignKey: "userId" });
  User.hasMany(Asset, {
    foreignKey: "userId",
    as: "profilePicture",
    scope: { key: "userImage", confirmed: true },
  });
  User.hasMany(Review, { foreignKey: "userId" });
  User.hasOne(UserRole, { foreignKey: "userId" });
  User.hasMany(Favorite, { foreignKey: "userId" });
  User.hasMany(Dispute, { foreignKey: "userId" });
  User.hasMany(Notification, { foreignKey: "userId" });
  User.hasMany(Comment, { foreignKey: "userId", as: "comments" });
  User.hasOne(UserProfile, { foreignKey: "userId" });
  User.belongsToMany(Permission, {
    through: UserPermission,
    as: "userToPermission",
    foreignKey: "userId",
    otherKey: "permissionId",
    onDelete: "cascade",
    unique: true,
  });
  User.hasMany(Token, { foreignKey: "userId" });
  //user Role
  UserRole.belongsTo(User, { foreignKey: "userId" });
  UserRole.belongsTo(EmployerProfile, {
    foreignKey: "relatedId",
    constraints: false,
    as: "employerProfile",
  });
  UserRole.belongsTo(ServiceProvider, {
    foreignKey: "relatedId",
    constraints: false,
    as: "serviceProvider",
  });
  //service
  Service.hasMany(Order, { foreignKey: "serviceId" });
  Service.belongsTo(User, { foreignKey: "userId" });
  Service.hasMany(Review, { foreignKey: "serviceId" });
  Service.hasMany(Favorite, { foreignKey: "serviceId" });
  // Service.hasMany Timeline
  Service.hasMany(Timeline, {
    foreignKey: "serviceId",
    constraints: false,
    as: "timelines",
    on: {
      serviceId: { [Op.col]: "Service.id" },
      "$Service.type$": "timeline",
    },
  });

  // Service.hasMany Variant
  Service.hasMany(Variant, {
    foreignKey: "serviceId",
    constraints: false,
    as: "variants",
    on: {
      serviceId: { [Op.col]: "Service.id" },
      "$Service.type$": "oneTime",
    },
  });

  Service.belongsTo(Subcategory, { foreignKey: "subcategoryId" });

  Service.belongsTo(ServiceProvider);
  //assets
  Asset.belongsTo(AssetTypes, { foreignKey: "key", targetKey: "key" });
  Asset.belongsTo(User, {
    foreignKey: "userId",
  });

  // Junction table relations
  Asset.belongsToMany(Post, {
    through: PostAsset,
    foreignKey: "assetId",
    otherKey: "postId",
    as: "posts",
  });
  Post.belongsToMany(Asset, {
    through: PostAsset,
    foreignKey: "postId",
    otherKey: "assetId",
    as: "assets",
  });

  Asset.belongsToMany(Comment, {
    through: CommentAsset,
    foreignKey: "assetId",
    otherKey: "commentId",
    as: "comments",
  });
  Comment.belongsToMany(Asset, {
    through: CommentAsset,
    foreignKey: "commentId",
    otherKey: "assetId",
    as: "assets",
  });

  Asset.belongsToMany(Service, {
    through: ServiceAsset,
    foreignKey: "assetId",
    otherKey: "serviceId",
    as: "services",
  });
  Service.belongsToMany(Asset, {
    through: ServiceAsset,
    foreignKey: "serviceId",
    otherKey: "assetId",
    as: "assets",
  });

  Asset.belongsToMany(User, {
    through: UserAsset,
    foreignKey: "assetId",
    otherKey: "userId",
    as: "users",
  });
  User.belongsToMany(Asset, {
    through: UserAsset,
    foreignKey: "userId",
    otherKey: "assetId",
    as: "assets",
  });

  Asset.belongsToMany(VerificationRequest, {
    through: VerificationRequestAsset,
    foreignKey: "assetId",
    otherKey: "verificationRequestId",
    as: "verificationRequests",
  });
  VerificationRequest.belongsToMany(Asset, {
    through: VerificationRequestAsset,
    foreignKey: "verificationRequestId",
    otherKey: "assetId",
    as: "assets",
  });

  //assetTypes
  AssetTypes.hasMany(Asset, { foreignKey: "key", targetKey: "key" });
  //review
  Review.belongsTo(Service, { foreignKey: "serviceId" });
  Review.belongsTo(User, { foreignKey: "userId", as: "user" });

  // service provider
  ServiceProvider.hasMany(Service);
  ServiceProvider.hasMany(Coupon);
  ServiceProvider.hasMany(Dispute, { foreignKey: "serviceProviderId" });
  ServiceProvider.hasMany(Asset);
  ServiceProvider.hasMany(UserRole, {
    foreignKey: "relatedId",
    constraints: false,
    scope: {
      relatedType: "ServiceProvider",
    },
    as: "roles",
  });
  //category - serviceProvider

  ServiceProvider.hasMany(Notification, { foreignKey: "serviceProviderId" });
  ServiceProvider.hasMany(ProviderEvent, {
    foreignKey: "serviceProviderId",
    as: "events",
  });
  ProviderEvent.belongsTo(ServiceProvider, { foreignKey: "serviceProviderId" });
  ProviderEvent.belongsTo(User, { foreignKey: "createdByUserId", as: "creator" });
  ProviderEvent.hasMany(EventRegistration, {
    foreignKey: "eventId",
    as: "registrations",
  });
  EventRegistration.belongsTo(ProviderEvent, { foreignKey: "eventId" });
  EventRegistration.belongsTo(User, {
    foreignKey: "userId",
    as: "user",
  });
  User.hasMany(EventRegistration, {
    foreignKey: "userId",
    as: "eventRegistrations",
  });
  ServiceProvider.hasMany(ProviderTeamInvite, {
    foreignKey: "serviceProviderId",
    as: "teamInvites",
  });
  ProviderTeamInvite.belongsTo(ServiceProvider, {
    foreignKey: "serviceProviderId",
    as: "serviceProvider",
  });
  ProviderTeamInvite.belongsTo(User, {
    foreignKey: "invitedByUserId",
    as: "invitedBy",
  });
  ProviderTeamInvite.belongsTo(User, {
    foreignKey: "acceptedByUserId",
    as: "acceptedBy",
  });
  // Affiliate program (ADR 0014)
  AffiliateProfile.belongsTo(User, { foreignKey: "userId", as: "user" });
  User.hasOne(AffiliateProfile, { foreignKey: "userId", as: "affiliateProfile" });
  AffiliateCommission.belongsTo(AffiliateProfile, {
    foreignKey: "affiliateProfileId",
    as: "affiliateProfile",
  });
  AffiliateProfile.hasMany(AffiliateCommission, {
    foreignKey: "affiliateProfileId",
    as: "commissions",
  });
  AffiliateCommission.belongsTo(Order, { foreignKey: "orderId", as: "order" });
  AffiliateCommission.belongsTo(User, {
    foreignKey: "clientUserId",
    as: "clientUser",
  });
  AffiliateCommission.belongsTo(AffiliatePayoutBatch, {
    foreignKey: "payoutBatchId",
    as: "payoutBatch",
  });
  AffiliatePayoutBatch.belongsTo(AffiliateProfile, {
    foreignKey: "affiliateProfileId",
    as: "affiliateProfile",
  });
  AffiliateProfile.hasMany(AffiliatePayoutBatch, {
    foreignKey: "affiliateProfileId",
    as: "payoutBatches",
  });
  AffiliatePayoutBatch.hasMany(AffiliateCommission, {
    foreignKey: "payoutBatchId",
    as: "commissions",
  });
  AffiliateInvite.belongsTo(AffiliateProfile, {
    foreignKey: "affiliateProfileId",
    as: "affiliateProfile",
  });
  AffiliateInvite.belongsTo(User, {
    foreignKey: "createdByAdminId",
    as: "createdByAdmin",
  });
  User.belongsTo(AffiliateProfile, {
    foreignKey: "referredByAffiliateId",
    as: "referredByAffiliate",
    constraints: false,
  });
  ServiceProvider.hasMany(Withdrawal, {
    foreignKey: "serviceProviderId",
    as: "withdrawals",
  });
  Withdrawal.belongsTo(ServiceProvider, { foreignKey: "serviceProviderId" });
  ServiceProvider.hasOne(ProviderSetting, {
    foreignKey: "serviceProviderId",
    as: "settings",
  });
  ProviderSetting.belongsTo(ServiceProvider, {
    foreignKey: "serviceProviderId",
  });
  User.hasOne(UserTwoFactorSetting, { foreignKey: "userId" });
  UserTwoFactorSetting.belongsTo(User, { foreignKey: "userId" });

  //category
  Category.hasMany(Subcategory, {
    foreignKey: "categoryId",
  });

  // Subcategory
  Subcategory.hasMany(Service, {
    foreignKey: "subcategoryId",
  });
  Subcategory.belongsTo(Category, {
    foreignKey: "categoryId",
  });

  // Employer portal (ADR 0015)
  EmployerProfile.belongsTo(User, { foreignKey: "userId", as: "user" });
  User.hasOne(EmployerProfile, { foreignKey: "userId", as: "employerProfile" });
  EmployerProfile.hasMany(UserRole, {
    foreignKey: "relatedId",
    constraints: false,
    scope: {
      relatedType: "EmployerProfile",
    },
    as: "roles",
  });
  EmployerProfile.hasMany(JobPost, {
    foreignKey: "employerProfileId",
    as: "jobPosts",
  });
  JobPost.belongsTo(EmployerProfile, {
    foreignKey: "employerProfileId",
    as: "employerProfile",
  });
  JobPost.belongsTo(User, { foreignKey: "createdByUserId", as: "createdBy" });
  EmployerProfile.hasMany(Introduction, {
    foreignKey: "employerProfileId",
    as: "introductions",
  });
  Introduction.belongsTo(EmployerProfile, {
    foreignKey: "employerProfileId",
    as: "employerProfile",
  });
  Introduction.belongsTo(User, {
    foreignKey: "candidateUserId",
    as: "candidate",
  });
  Introduction.belongsTo(JobPost, {
    foreignKey: "jobPostId",
    as: "jobPost",
    constraints: false,
  });
  EmployerInvite.belongsTo(User, {
    foreignKey: "invitedByUserId",
    as: "invitedBy",
  });
  EmployerInvite.belongsTo(User, {
    foreignKey: "acceptedByUserId",
    as: "acceptedBy",
  });

  //favorite
  Favorite.belongsTo(User, {
    foreignKey: "userId",
  });
  Favorite.belongsTo(Service, {
    foreignKey: "serviceId",
  });

  // voice calls
  Chat.hasMany(Call, { foreignKey: "chatId", as: "calls" });
  Call.belongsTo(Chat, { foreignKey: "chatId" });
  Call.hasMany(CallRecording, {
    foreignKey: "callId",
    as: "recordings",
    onDelete: "CASCADE",
  });
  CallRecording.belongsTo(Call, { foreignKey: "callId", as: "call" });
  CallRecording.belongsTo(User, { foreignKey: "userId", as: "author" });

  // timeline cohort chat
  Chat.belongsTo(Timeline, { foreignKey: "timelineId", as: "timeline" });
  Timeline.hasMany(Chat, { foreignKey: "timelineId", as: "chats" });

  // service-linked pre-sale enquiries
  Chat.belongsTo(Service, { foreignKey: "serviceId", as: "service" });
  Service.hasMany(Chat, { foreignKey: "serviceId", as: "chats" });

  // money ledger + invoices
  LedgerEntry.belongsTo(Order, { foreignKey: "orderId" });
  LedgerEntry.belongsTo(User, { foreignKey: "userId" });
  LedgerEntry.belongsTo(ServiceProvider, { foreignKey: "serviceProviderId" });
  Order.hasMany(LedgerEntry, { foreignKey: "orderId", as: "ledgerEntries" });
  CreditReservation.belongsTo(User, { foreignKey: "userId" });
  CreditReservation.belongsTo(Order, { foreignKey: "orderId" });
  User.hasMany(CreditReservation, { foreignKey: "userId", as: "creditReservations" });
  Order.hasMany(CreditReservation, { foreignKey: "orderId", as: "creditReservations" });
  Invoice.belongsTo(Order, { foreignKey: "orderId" });
  Invoice.belongsTo(User, { foreignKey: "userId" });
  Invoice.belongsTo(ServiceProvider, { foreignKey: "serviceProviderId" });
  Order.hasOne(Invoice, { foreignKey: "orderId" });

  // badges
  Badge.hasMany(ProviderBadge, { foreignKey: "badgeId", as: "awards" });
  ProviderBadge.belongsTo(Badge, { foreignKey: "badgeId", as: "badge" });
  ServiceProvider.hasMany(ProviderBadge, {
    foreignKey: "serviceProviderId",
    as: "badges",
  });
  ProviderBadge.belongsTo(ServiceProvider, {
    foreignKey: "serviceProviderId",
    as: "provider",
  });

  // support reports (ticket store)
  User.hasMany(SupportReport, {
    foreignKey: "reporterUserId",
    as: "supportReports",
    constraints: false,
  });
  SupportReport.belongsTo(User, {
    foreignKey: "reporterUserId",
    as: "reporter",
    constraints: false,
  });
  ServiceProvider.hasMany(SupportReport, {
    foreignKey: "providerId",
    as: "supportReports",
    constraints: false,
  });
  SupportReport.belongsTo(ServiceProvider, {
    foreignKey: "providerId",
    as: "provider",
    constraints: false,
  });

  // account deletion requests
  AccountDeletionRequest.belongsTo(User, { foreignKey: "userId" });
  User.hasMany(AccountDeletionRequest, { foreignKey: "userId" });

  // provider type change requests
  ProviderTypeRequest.belongsTo(ServiceProvider, {
    foreignKey: "providerId",
  });
  ServiceProvider.hasMany(ProviderTypeRequest, {
    foreignKey: "providerId",
  });
  ProviderTypeRequest.belongsTo(User, {
    foreignKey: "reviewedBy",
    as: "reviewer",
    constraints: false,
  });

  // event comments
  Comment.belongsTo(ProviderEvent, {
    foreignKey: "eventId",
    as: "event",
    constraints: false,
  });
  ProviderEvent.hasMany(Comment, {
    foreignKey: "eventId",
    as: "comments",
    constraints: false,
  });

  //permission
  Permission.belongsToMany(User, {
    as: "permissionToUser",
    through: UserPermission,
    foreignKey: "permissionId",
    otherKey: "userId",
    onDelete: "cascade",
    unique: true,
  });
  return true;
};

defineConstrains();

const db = {
  User,
  AssetTypes,
  Asset,
  Review,
  Coupon,
  Chat,
  Call,
  CallRecording,
  Permission,
  UserPermission,
  UserRole,
  UserProfile,
  Timeline,
  Variant,
  Post,
  Category,
  Subcategory,

  ServiceProvider,
  Service,
  Order,
  StripeEvent,
  Comment,
  Favorite,
  Dispute,
  Notification,
  Subscriber,
  Event,
  Token,
  Payout,
  AuditLog,
  VerificationRequest,
  ProviderEvent,
  EventRegistration,
  ProviderTeamInvite,
  Withdrawal,
  ProviderSetting,
  UserTwoFactorSetting,
  PostAsset,
  CommentAsset,
  ServiceAsset,
  UserAsset,
  VerificationRequestAsset,
  AnalyticsEvent,
  AnalyticsSession,
  AnalyticsDailyMetric,
  AnalyticsConsent,
  PathProgress,
  LedgerEntry,
  CreditReservation,
  Invoice,
  Badge,
  ProviderBadge,
  SupportReport,
  AccountDeletionRequest,
  ProviderTypeRequest,
  AffiliateProfile,
  AffiliateCommission,
  AffiliatePayoutBatch,
  AffiliateInvite,
  EmployerProfile,
  EmployerInvite,
  JobPost,
  Introduction,
  SafetySignal,
  SafetyAlertRule,
  SafetyRiskScore,
};

export default db;
