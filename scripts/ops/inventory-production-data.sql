-- Read-only inventory used for the T2 production-data owner decision.
-- Run against production with:
--   docker exec -i ga-prod-postgres psql -U ga_prod -d germany_assist_prod -P pager=off < inventory-production-data.sql

\echo 'User accounts by email domain'
SELECT split_part(email, '@', 2) AS domain, count(*) AS users
FROM users
GROUP BY 1
ORDER BY 2 DESC, 1;

\echo 'Admin and super-admin roles'
SELECT role,
       count(*) AS total,
       count(*) FILTER (WHERE is_active) AS active
FROM user_roles
WHERE role IN ('admin', 'super_admin')
GROUP BY role
ORDER BY role;

\echo 'Active admin / super-admin accounts'
SELECT u.id, u.email, ur.role, u.created_at::date AS created
FROM users u
JOIN user_roles ur ON ur.user_id = u.id
WHERE ur.role IN ('admin', 'super_admin')
  AND ur.is_active = true
ORDER BY u.email;

\echo 'Seeded/demo content counts'
SELECT 'users' AS table_name, count(*) AS rows FROM users
UNION ALL SELECT 'services', count(*) FROM services
UNION ALL SELECT 'service_providers', count(*) FROM service_providers
UNION ALL SELECT 'employers', count(*) FROM employers
UNION ALL SELECT 'orders', count(*) FROM orders
UNION ALL SELECT 'reviews', count(*) FROM reviews
UNION ALL SELECT 'timelines', count(*) FROM timelines
UNION ALL SELECT 'posts', count(*) FROM posts
UNION ALL SELECT 'comments', count(*) FROM comments
UNION ALL SELECT 'provider_events', count(*) FROM provider_events
UNION ALL SELECT 'event_registrations', count(*) FROM event_registrations
UNION ALL SELECT 'chats', count(*) FROM chats
UNION ALL SELECT 'notifications', count(*) FROM notifications
UNION ALL SELECT 'assets', count(*) FROM assets
UNION ALL SELECT 'verification_requests', count(*) FROM verification_requests
UNION ALL SELECT 'disputes', count(*) FROM disputes
UNION ALL SELECT 'withdrawals', count(*) FROM withdrawals
UNION ALL SELECT 'payouts', count(*) FROM payouts
UNION ALL SELECT 'provider_badges', count(*) FROM provider_badges
UNION ALL SELECT 'stripe_events', count(*) FROM stripe_events
ORDER BY table_name;
