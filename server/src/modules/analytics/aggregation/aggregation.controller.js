import aggregationService from "./aggregation.service.js";

/**
 * Super Admin analytics read endpoints.
 *
 * Every JSON response uses the shared envelope:
 *   { success: true, data, meta: { from, to, generatedAt } }
 * `from`/`to` are ISO strings; invalid input falls back to the last 30 days.
 */

const sendData = (res, data, range) =>
  res.json({
    success: true,
    data,
    meta: {
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      generatedAt: new Date().toISOString(),
    },
  });

const withRange = (handler) => async (req, res, next) => {
  try {
    const range = aggregationService.resolveRange(
      req.query.from,
      req.query.to,
    );
    const data = await handler(range, req);
    return sendData(res, data, range);
  } catch (error) {
    return next(error);
  }
};

export const overviewController = withRange((range) =>
  aggregationService.getOverview(range),
);

export const trafficController = withRange((range) =>
  aggregationService.getTraffic(range),
);

export const geographyController = withRange((range) =>
  aggregationService.getGeography(range),
);

export const registrationsController = withRange((range) =>
  aggregationService.getRegistrations(range),
);

export const marketplaceController = withRange((range) =>
  aggregationService.getMarketplace(range),
);

export const revenueController = withRange((range) =>
  aggregationService.getRevenue(range),
);

export const retentionController = withRange((range) =>
  aggregationService.getRetention(range),
);

export const operationsController = withRange((range) =>
  aggregationService.getOperations(range),
);

export const pathsController = withRange((range) =>
  aggregationService.getPaths(range),
);

export const alertsController = withRange((range) =>
  aggregationService.getAlerts(range),
);

export async function exportController(req, res, next) {
  try {
    const range = aggregationService.resolveRange(
      req.query.from,
      req.query.to,
    );
    const { csv, filename } = await aggregationService.getExport(
      range,
      req.query.metric,
    );

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`,
    );
    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
}

export default {
  overviewController,
  trafficController,
  geographyController,
  registrationsController,
  marketplaceController,
  revenueController,
  retentionController,
  operationsController,
  pathsController,
  alertsController,
  exportController,
};
