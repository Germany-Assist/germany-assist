import supportService from "./support.service.js";

export async function createReport(req, res, next) {
  try {
    const result = await supportService.submitReport(req.auth, req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export default { createReport };
