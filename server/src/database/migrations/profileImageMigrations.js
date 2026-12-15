import { sequelize } from "../../configs/database.js";

/**
 * Profile image repairs.
 *
 * 1. Keep the server-side upload ceiling in sync with the 5 MB limit the
 *    profile page advertises. Mobile photos routinely exceed the old 3 MB.
 * 2. Restore avatars that were hidden by the old replace flow. It marked the
 *    first user in the table as unconfirmed instead of the caller, leaving
 *    users with a profile image that no longer resolved. Only users with no
 *    confirmed image are touched, so a deliberately removed photo is never
 *    resurrected.
 */
export async function applyProfileImageMigrations() {
  await sequelize.query(
    `UPDATE asset_types
        SET size = 5242880,
            updated_at = NOW()
      WHERE key = 'userImage'
        AND size < 5242880`,
  );

  // Verification uploads advertise 5 MB in the portal; keep both document and
  // image constraints aligned instead of the legacy 3 MB seed values.
  await sequelize.query(
    `UPDATE asset_types
        SET size = 5242880,
            updated_at = NOW()
      WHERE key IN ('verificationDocument', 'verificationImage')
        AND size < 5242880`,
  );

  await sequelize.query(`
    WITH uploads AS (
      SELECT user_id, name, MAX(id) AS max_id
        FROM assets
       WHERE key = 'userImage'
         AND deleted_at IS NULL
       GROUP BY user_id, name
    ),
    latest AS (
      SELECT user_id, name,
             ROW_NUMBER() OVER (
               PARTITION BY user_id ORDER BY max_id DESC
             ) AS upload_rank
        FROM uploads
    ),
    hidden_users AS (
      SELECT user_id
        FROM assets
       WHERE key = 'userImage'
         AND deleted_at IS NULL
       GROUP BY user_id
      HAVING COUNT(*) FILTER (WHERE confirmed) = 0
    )
    UPDATE assets AS asset
       SET confirmed = true,
           updated_at = NOW()
      FROM latest
      JOIN hidden_users ON hidden_users.user_id = latest.user_id
     WHERE latest.upload_rank = 1
       AND asset.key = 'userImage'
       AND asset.deleted_at IS NULL
       AND asset.user_id = latest.user_id
       AND asset.name = latest.name
       AND asset.confirmed = false
  `);
}

export default applyProfileImageMigrations;
