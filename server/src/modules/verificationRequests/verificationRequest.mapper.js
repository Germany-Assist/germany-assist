import { generateDownloadUrl } from "../../configs/s3Configs.js";
import hashIdUtil from "../../utils/hashId.util.js";

const encodeId = (id) =>
  id !== null && id !== undefined ? hashIdUtil.hashIdEncode(id) : null;

const userSummary = (request) => {
  const user = request.User;
  if (!user) return null;
  const name =
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.email ||
    null;
  return {
    id: encodeId(user.id),
    name,
    email: user.email || null,
  };
};

const providerSummary = (request) => {
  const provider = request.ServiceProvider;
  if (!provider) return null;
  // The public provider profile route (`/service-provider/:id`) still takes
  // the numeric provider id, so keep it unhashed here.
  return {
    id: provider.id,
    name: provider.name || null,
    email: provider.email || null,
    isVerified: Boolean(provider.isVerified),
  };
};

const assetsFor = async (assets = []) =>
  Promise.all(
    assets.filter(Boolean).map(async (asset) => ({
      id: asset.id,
      url: await generateDownloadUrl(asset.url),
      label: asset.label,
      mediaType: asset.mediaType || null,
    })),
  );

// Only the admin queue needs this flag; it lets the table warn before an admin
// tries to approve a category whose provider has no approved identity yet.
const identityApprovalFlag = (request, approvedIdentityProviderIds) => {
  if (!approvedIdentityProviderIds) return {};
  return {
    identityApproved: request.serviceProviderId
      ? approvedIdentityProviderIds.has(request.serviceProviderId)
      : null,
  };
};

const singleRequestMapper = async (
  request,
  { approvedIdentityProviderIds } = {},
) => {
  return {
    id: hashIdUtil.hashIdEncode(request.id),
    serviceProviderId: request.serviceProviderId,
    serviceProvider: providerSummary(request),
    submittedBy: userSummary(request),
    type: request.type,
    status: request.status,
    adminNote: request.adminNote,
    relatedId:
      request.relatedId != null
        ? hashIdUtil.hashIdEncode(request.relatedId)
        : null,
    credentialKey: request.credentialKey || null,
    ...identityApprovalFlag(request, approvedIdentityProviderIds),
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
    assets: await assetsFor(request.assets || []),
  };
};

const multiRequestMapper = async (
  requests,
  { approvedIdentityProviderIds } = {},
) => {
  return await Promise.all(
    requests.map(async (request) => {
      return {
        id: hashIdUtil.hashIdEncode(request.id),
        serviceProviderId: request.serviceProviderId,
        serviceProvider: providerSummary(request),
        submittedBy: userSummary(request),
        type: request.type,
        status: request.status,
        adminNote: request.adminNote,
        relatedId:
          request.relatedId != null
            ? hashIdUtil.hashIdEncode(request.relatedId)
            : null,
        credentialKey: request.credentialKey || null,
        ...identityApprovalFlag(request, approvedIdentityProviderIds),
        createdAt: request.createdAt,
        updatedAt: request.updatedAt,
        assets: await assetsFor(request.assets || []),
      };
    }),
  );
};

const verificationRequestMappers = { multiRequestMapper, singleRequestMapper };
export default verificationRequestMappers;
