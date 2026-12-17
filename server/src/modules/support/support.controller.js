import supportService from "./support.service.js";

export async function createReport(req, res, next) {
  try {
    const result = await supportService.submitReport(req.auth, req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function listMine(req, res, next) {
  try {
    const data = await supportService.listMyReports(req.auth);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listAdmin(req, res, next) {
  try {
    const result = await supportService.listAdminReports(req.query);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAdmin(req, res, next) {
  try {
    const data = await supportService.getAdminReport(req.params.id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateAdmin(req, res, next) {
  try {
    const data = await supportService.updateAdminReport(
      req.params.id,
      req.body,
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export default {
  createReport,
  listMine,
  listAdmin,
  getAdmin,
  updateAdmin,
};
