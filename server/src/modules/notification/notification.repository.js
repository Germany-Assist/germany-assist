import { fn, col } from "sequelize";
import db from "../../database/index.js";

export const getAll = async (limit = 10, offset = 0, filters) => {
  const { rows, count } = await db.Notification.findAndCountAll({
    where: { ...filters },
    attributes: [
      "id",
      "title",
      "message",
      "isRead",
      "type",
      "category",
      "tag",
      "isUrgent",
      "url",
      "metadata",
      "createdAt",
    ],
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });
  return [rows, count];
};

/**
 * Category totals for the notification centre filter chips. The query ignores
 * read/category/period filters on purpose: the counts stay stable while the
 * user narrows the feed.
 */
export const getCounts = async (recipientFilters) => {
  const rows = await db.Notification.findAll({
    where: { ...recipientFilters },
    attributes: [
      "category",
      "isUrgent",
      "isRead",
      [fn("COUNT", col("id")), "count"],
    ],
    group: ["category", "isUrgent", "isRead"],
    raw: true,
  });

  const categories = {
    all: 0,
    urgent: 0,
    orders: 0,
    finance: 0,
    verification: 0,
    system: 0,
  };
  let unread = 0;

  for (const row of rows) {
    const count = Number(row.count) || 0;
    const isRead = row.isRead ?? row.is_read;
    const isUrgent = row.isUrgent ?? row.is_urgent;
    const category = row.category || "system";
    categories.all += count;
    if (!isRead) unread += count;
    if (isUrgent) categories.urgent += count;
    if (Object.hasOwn(categories, category)) categories[category] += count;
  }

  return { categories, unread };
};

export const updateRead = async (filters, isRead = true) => {
  return await db.Notification.update(
    { isRead },
    {
      where: filters,
    },
  );
};
const metaRepository = { getAll, getCounts, updateRead };
export default metaRepository;
