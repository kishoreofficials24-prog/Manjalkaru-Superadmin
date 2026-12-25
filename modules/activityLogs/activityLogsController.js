const activityLogsModel = require("./activityLogsModel");

// GET /api/activity-logs
async function getActivityLogs(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
    );

    const offset = (page - 1) * limit;

    const filters = {
      search: String(req.query.search || "").trim(),
      action: String(req.query.action || "").trim(),
      userId: req.query.userId || null,
      startDate: req.query.startDate || null,
      endDate: req.query.endDate || null,
      limit,
      offset,
    };

    const [logs, total] = await Promise.all([
      activityLogsModel.getActivityLogs(filters),
      activityLogsModel.countActivityLogs(filters),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        logs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/activity-logs/:id
async function getActivityLogById(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity log ID",
      });
    }

    const log = await activityLogsModel.getActivityLogById(id);

    if (!log) {
      return res.status(404).json({
        success: false,
        message: "Activity log not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: log,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getActivityLogs,
  getActivityLogById,
};