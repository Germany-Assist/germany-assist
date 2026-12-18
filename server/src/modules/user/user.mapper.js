import { generateDownloadUrl } from "../../configs/s3Configs.js";
import hashIdUtil from "../../utils/hashId.util.js";
const sanitizeUser = async (user) => {
  let favorites = [];
  let orders = [];
  let signedImage, imageKey;
  if (user.favorites && user.favorites.length > 0) {
    favorites = user.favorites.map((i) => {
      return {
        id: hashIdUtil.hashIdEncode(i.id),
        service: { ...i.Service, id: hashIdUtil.hashIdEncode(i.Service.id) },
      };
    });
  }

  if (user.Orders && user.Orders.length > 0) {
    orders = user.Orders.map((i) => {
      return {
        serviceId: hashIdUtil.hashIdEncode(i.serviceId),
        orderId: hashIdUtil.hashIdEncode(i.id),
        status: i.status,
        type: i.timeline ? "timeline" : "oneTime",
        timeline: i.timeline
          ? {
              ...i.timeline,
              id: hashIdUtil.hashIdEncode(i.timeline?.id),
              serviceId: hashIdUtil.hashIdEncode(i.timeline?.serviceId),
            }
          : null,
        variant: i.variant
          ? {
              ...i.variant,
              id: hashIdUtil.hashIdEncode(i.variant?.id),
              serviceId: hashIdUtil.hashIdEncode(i.variant?.serviceId),
            }
          : null,
      };
    });
  }

  if (user.profilePicture && user.profilePicture.length > 0) {
    if (user.profilePicture[0]?.isLocal) {
      signedImage = await generateDownloadUrl(user?.profilePicture[0]?.url);
    } else {
      signedImage = user?.profilePicture[0]?.url;
    }
    imageKey = user?.profilePicture[0]?.name;
  }
  const levelCalc = () => {
    const role = user.UserRole.role;
    if (role == "client") {
      return "ready";
    } else if (
      role == "service_provider_root" ||
      role == "service_provider_rep"
    ) {
      return "accepted";
    } else if (role == "employer_root" || role == "employer_rep") {
      // Invite-only employers are pre-vetted by the admin invite (ADR 0015).
      return "accepted";
    } else if (role == "admin") {
      return "alert";
    }
  };
  user = {
    id: hashIdUtil.hashIdEncode(user.id),
    firstName: user.firstName,
    lastName: user.lastName,
    dob: user.dob,
    email: user.email,
    phoneNumber: user.UserProfile?.phoneNumber || user.phoneNumber || null,
    nationality: user.UserProfile?.nationality || null,
    countryOfResidence: user.UserProfile?.countryOfResidence || null,
    city: user.UserProfile?.city || null,
    // Employer candidate-search opt-in (ADR 0015) — exposed so the client can
    // render the honest current state of the toggle.
    openToWork: Boolean(user.UserProfile?.openToWork),
    openToWorkSince: user.UserProfile?.openToWorkSince || null,
    image: signedImage,
    imageKey: imageKey,
    isVerified: user.isVerified,
    identityVerified: Boolean(user.identityVerified),
    onboardingCompletedAt: user.onboardingCompletedAt || null,
    createdAt: user.createdAt || null,
    role: user.UserRole.role,
    providerType:
      user.UserRole.relatedType === "ServiceProvider"
        ? user.UserRole.serviceProvider?.type || null
        : null,
    relatedType: user.UserRole.relatedType,
    relatedId: user.UserRole.relatedId,
    favorites,
    orders,
    level: levelCalc(),
  };
  return user;
};

const userMapper = {
  sanitizeUser,
};
export default userMapper;
