import assert from "node:assert/strict";
import {
  assertFilesExist,
  readText,
} from "../lib/checkUtils.mjs";

/**
 * Contract check for the provider type change gate.
 * Fast, deterministic and DB-free: verifies that freelancer → company/school
 * changes are refused by the profile update endpoint, that the request module
 * exposes the submit/status/admin review endpoints with the right role gates,
 * that approval applies the requested type, and that the client surfaces
 * (locked select, request dialog, admin queue) stay wired.
 */
export const providerTypeRequestChecks = {
  async "provider-type-change-gate"(repoRoot) {
    assertFilesExist(
      repoRoot,
      [
        "server/src/database/migrations/versions/0018_provider_type_requests.js",
        "server/src/database/models/providerTypeRequest.js",
        "server/src/modules/providerTypeRequests/providerTypeRequest.routes.js",
        "server/src/modules/providerTypeRequests/providerTypeRequest.controller.js",
        "server/src/modules/providerTypeRequests/providerTypeRequest.services.js",
        "server/src/modules/providerTypeRequests/providerTypeRequest.validators.js",
        "client/src/features/profile/CompanyUpgradeRequestModal.jsx",
        "client/src/features/Dashboard/tabs/admin/AdminTypeRequests.jsx",
        "client/src/api/providerTypeRequestsApi.js",
      ],
      "provider type request files",
    );

    // 1. The profile update endpoint refuses freelancer → company/school.
    const providerServices = readText(
      repoRoot,
      "server/src/modules/serviceProvider/serviceProvider.services.js",
    );
    assert.match(
      providerServices,
      /export const assertCanChangeProviderType = async/,
      "assertCanChangeProviderType must stay exported",
    );
    assert.match(
      providerServices,
      /TYPE_CHANGE_REQUIRES_REVIEW/,
      "freelancer → company/school must be refused with TYPE_CHANGE_REQUIRES_REVIEW",
    );
    assert.match(
      providerServices,
      /403,\s*\n?\s*"TYPE_CHANGE_REQUIRES_REVIEW"/,
      "the type change gate must answer 403",
    );
    const providerController = readText(
      repoRoot,
      "server/src/modules/serviceProvider/serviceProvider.controller.js",
    );
    assert.match(
      providerController,
      /assertCanChangeProviderType/,
      "the profile update controller must call assertCanChangeProviderType",
    );

    // 2. The request module exposes the flow with role gates.
    const routes = readText(
      repoRoot,
      "server/src/modules/providerTypeRequests/providerTypeRequest.routes.js",
    );
    assert.match(routes, /post\(\s*\n?\s*"\/request"/);
    assert.match(routes, /get\(\s*\n?\s*"\/my-request"/);
    assert.match(routes, /get\(\s*\n?\s*"\/admin\/list"/);
    assert.match(routes, /post\(\s*\n?\s*"\/admin\/:id\/approve"/);
    assert.match(routes, /post\(\s*\n?\s*"\/admin\/:id\/reject"/);
    assert.match(
      routes,
      /requireRoles\(\["service_provider_root"\]\)/,
      "submitting a type request must be root-only",
    );
    assert.match(
      routes,
      /requireRoles\(\["admin", "super_admin"\]\)/,
      "review endpoints must be admin/super_admin only",
    );
    const mounted = readText(repoRoot, "server/src/routes/index.routes.js");
    assert.match(
      mounted,
      /"\/provider-type-requests", providerTypeRequestRouter/,
      "the module must be mounted at /provider-type-requests",
    );

    // 3. Approval applies the requested type to the provider profile.
    const services = readText(
      repoRoot,
      "server/src/modules/providerTypeRequests/providerTypeRequest.services.js",
    );
    assert.match(
      services,
      /type: request\.requestedType/,
      "approval must set service_providers.type to the requested type",
    );
    assert.match(
      services,
      /status: "approved"/,
      "approval must mark the request approved",
    );
    assert.match(
      services,
      /providerTypeRequestDocument/,
      "documents must use the providerTypeRequestDocument asset type",
    );

    // 4. Migration creates the table and the one-pending-per-provider guard.
    const migration = readText(
      repoRoot,
      "server/src/database/migrations/versions/0018_provider_type_requests.js",
    );
    assert.match(migration, /id: "0018_provider_type_requests"/);
    assert.match(migration, /CREATE TABLE IF NOT EXISTS provider_type_requests/);
    assert.match(
      migration,
      /provider_type_requests_one_pending/,
      "one pending request per provider must be enforced by a unique index",
    );

    // 5. Client surfaces stay wired: locked select, request dialog, admin queue.
    const editModal = readText(
      repoRoot,
      "client/src/features/profile/ProviderEditModal.jsx",
    );
    assert.match(
      editModal,
      /disabled=\{isFreelancer\}/,
      "the type select must be disabled for freelancer accounts",
    );
    assert.match(
      editModal,
      /onRequestTypeChange/,
      "the editor must hand off to the type request flow",
    );
    const routesConfig = readText(
      repoRoot,
      "client/src/config/routesConfig.js",
    );
    assert.match(
      routesConfig,
      /path: "type-requests"/,
      "the admin review queue must stay routed",
    );
  },
};
