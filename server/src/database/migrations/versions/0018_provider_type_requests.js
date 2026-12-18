import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Provider type change requests: a freelancer provider asking to become a
 * "company" or "school" account submits legal details plus supporting
 * documents here, and an admin approves or rejects the request. Approval is
 * what actually changes service_providers.type — the plain profile update
 * endpoint refuses freelancer → company/school changes.
 *
 * Also registers the asset type used for the supporting documents. The
 * binaries are stored through the standard asset pipeline with the uploading
 * user as owner; the request row keeps the asset ids in its documents JSONB.
 *
 * Every statement is idempotent so the migration can run against a fresh
 * database created by the model sync and against existing installations.
 */
export default {
  id: "0018_provider_type_requests",
  name: "provider type change requests with document uploads and admin review",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type
           WHERE typname = 'enum_provider_type_requests_requested_type'
        ) THEN
          CREATE TYPE enum_provider_type_requests_requested_type AS ENUM (
            'company',
            'school'
          );
        END IF;
      END $$;
    `);

    await sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type
           WHERE typname = 'enum_provider_type_requests_status'
        ) THEN
          CREATE TYPE enum_provider_type_requests_status AS ENUM (
            'pending',
            'approved',
            'rejected'
          );
        END IF;
      END $$;
    `);

    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS provider_type_requests (
        id SERIAL PRIMARY KEY,
        provider_id INTEGER NOT NULL,
        requested_type enum_provider_type_requests_requested_type NOT NULL,
        status enum_provider_type_requests_status NOT NULL DEFAULT 'pending',
        legal_name VARCHAR(200) NOT NULL,
        registration_number VARCHAR(80),
        vat_id VARCHAR(40),
        legal_address VARCHAR(255) NOT NULL,
        notes TEXT,
        documents JSONB NOT NULL DEFAULT '[]'::jsonb,
        reviewed_by INTEGER,
        reviewed_at TIMESTAMP WITH TIME ZONE,
        rejection_reason TEXT,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      );
    `);

    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS provider_type_requests_provider_id_idx
        ON provider_type_requests (provider_id)
    `);
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS provider_type_requests_status_idx
        ON provider_type_requests (status)
    `);
    // One pending request per provider, enforced at the database level too.
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS provider_type_requests_one_pending
        ON provider_type_requests (provider_id)
        WHERE status = 'pending'
    `);

    // Asset type for the supporting documents (PDF/JPG/PNG, 5 MB cap, magic
    // byte validated by the standard upload pipeline). Owner type "user"
    // reuses the existing user asset junction — no new enum value needed.
    const [assetTypesTable] = await sequelize.query(
      `SELECT to_regclass('public.asset_types') AS table_name`,
    );
    if (assetTypesTable?.[0]?.table_name) {
      const AssetTypes = (await import("../../models/assetTypes.js")).default;
      await AssetTypes.findOrCreate({
        where: { key: "providerTypeRequestDocument" },
        defaults: {
          key: "providerTypeRequestDocument",
          limit: "*",
          basekey: "documents/provider-type-requests",
          size: 5242880,
          thumb: false,
          mediaType: "document",
          ownerType: "user",
        },
      });
    }
  },
};
