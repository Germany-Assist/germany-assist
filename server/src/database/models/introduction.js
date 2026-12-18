import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";
import { v4 as uuidv4 } from "uuid";

/**
 * The monetization anchor (ADR 0015 §1/§4.1/§9). Every employer-candidate
 * connection is recorded here as the billing/attribution source of truth, so
 * Germany Assist stays in the loop on every interaction. `feeAmount` /
 * `feeStatus` / `feeDescription` are nullable placeholders reserved for future
 * pricing — no payment is enforced in Phase 1, but the data model captures the
 * events any future pricing model (per-introduction, subscription, success
 * fee) would attach to.
 *
 * `jobPostId` is null for direct-message introductions. `employerNotes` are
 * private to the employer and never shown to the candidate.
 */
class Introduction extends Model {}

Introduction.init(
  {
    id: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: uuidv4,
      unique: true,
      primaryKey: true,
    },
    employerProfileId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    candidateUserId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    jobPostId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    source: {
      type: DataTypes.ENUM("contact_request", "direct_message"),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(
        "sent",
        "accepted",
        "declined",
        "in_conversation",
        "hired",
        "closed",
      ),
      allowNull: false,
      defaultValue: "sent",
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    employerNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    // Super_admin oversight note (ADR 0017 §3.2.6) — e.g. "verified with
    // employer by phone". Never shown to the employer or candidate; distinct
    // from employerNotes, which stay private to the employer and are never
    // returned by admin endpoints (ADR 0017 §7.5).
    adminNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    // Reserved for future pricing (ADR 0015 §9) — not enforced in Phase 1.
    feeAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    feeStatus: {
      type: DataTypes.ENUM("none", "pending", "invoiced", "paid", "waived"),
      allowNull: false,
      defaultValue: "none",
    },
    feeDescription: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "introductions",
    underscored: true,
    indexes: [
      { fields: ["employer_profile_id"] },
      { fields: ["candidate_user_id"] },
      { fields: ["status"] },
      { fields: ["job_post_id"] },
    ],
  },
);

export default Introduction;
