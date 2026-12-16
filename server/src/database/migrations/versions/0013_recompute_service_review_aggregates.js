import { sequelize as defaultSequelize } from "../../../configs/database.js";

/**
 * Recompute services.rating / services.total_reviews from active
 * (non-soft-deleted) Review rows. Services without active reviews are reset to
 * 0/0 so stale seed/bookkeeping values cannot contradict the review list.
 * Idempotent; works on empty tables and never alters the schema.
 */
export default {
  id: "0013_recompute_service_review_aggregates",
  name: "recompute service review aggregates from active reviews",
  async up({ sequelize = defaultSequelize } = {}) {
    await sequelize.query(`
      UPDATE services
         SET total_reviews = agg.active_review_count,
             rating = agg.active_review_average
        FROM (
          SELECT s.id AS service_id,
                 COUNT(r.id)::integer AS active_review_count,
                 COALESCE(
                   ROUND(AVG(r.rating)::numeric, 2),
                   0
                 )::double precision AS active_review_average
            FROM services s
            LEFT JOIN reviews r
              ON r.service_id = s.id
             AND r.deleted_at IS NULL
           GROUP BY s.id
        ) AS agg
       WHERE services.id = agg.service_id
    `);
  },
};
