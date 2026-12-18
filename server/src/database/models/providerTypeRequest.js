import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

/**
 * A provider's request to change its account type away from "freelancer"
 * (to "company" or "school"). Freelancer → company/school changes carry
 * legal/tax implications, so they never happen through the plain profile
 * update endpoint: the provider submits this request with legal details and
 * supporting documents, and an admin approves or rejects it. On approval the
 * service_providers.type column is updated by the module that owns this flow.
 */
class ProviderTypeRequest extends Model {}

ProviderTypeRequest.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    providerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: { msg: "ProviderId must be an integer" },
      },
    },
    requestedType: {
      type: DataTypes.ENUM("company", "school"),
      allowNull: false,
      validate: {
        isIn: {
          args: [["company", "school"]],
          msg: "Requested type must be 'company' or 'school'",
        },
      },
    },
    status: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      allowNull: false,
      defaultValue: "pending",
      validate: {
        isIn: {
          args: [["pending", "approved", "rejected"]],
          msg: "Status must be 'pending', 'approved' or 'rejected'",
        },
      },
    },
    legalName: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    registrationNumber: {
      type: DataTypes.STRING(80),
      allowNull: true,
    },
    vatId: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    legalAddress: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    // Denormalised document metadata: [{ assetId, fileName, contentType }].
    // The binaries live in the asset store; the owning user link is kept
    // through the standard user asset junction.
    documents: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    },
    reviewedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    reviewedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    rejectionReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "provider_type_requests",
    underscored: true,
    indexes: [
      { fields: ["provider_id"] },
      { fields: ["status"] },
      {
        // One pending request per provider, enforced at the database level
        // too. Mirrors migration 0018's partial unique index so sync-built
        // dev/test databases carry the same guard (review fix: the model
        // previously declared no unique index at all).
        unique: true,
        name: "provider_type_requests_one_pending",
        fields: ["provider_id"],
        where: { status: "pending" },
      },
    ],
  },
);

export default ProviderTypeRequest;
