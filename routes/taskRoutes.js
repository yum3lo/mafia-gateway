import express from "express";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { authorize } from "../middleware/authorize.js";
import logger from "../utils/logger.js";
import { cache } from "../middleware/cache.js";

const router = express.Router();
const TASK_SERVICE_NAME = "task-service";

async function routeAuth(req, res, next) {
  try {
    const incomingKey = req.headers["x-internal-service"];
    const configuredKey = process.env.INTERNAL_SERVICE_KEY;

    if (incomingKey) {
      if (!configuredKey || incomingKey === configuredKey) {
        req.isInternalService = true;
        return next();
      }
    }
    return await authorize(req, res, next);
  } catch (err) {
    logger.error(`[Gateway] Unauthorized access: ${err.message}`);
    return res.status(401).json({ status: "error", message: "Unauthorized" });
  }
}

router.use(routeAuth);

const jsonHeaders = (extra = {}) => ({
  "Content-Type": "application/json",
  ...extra,
});

const buildForwardHeaders = (req, extra = {}) => {
  const headers = { ...(req.headers || {}), ...extra };
  delete headers.host;
  delete headers["content-length"];
  return headers;
};

const forwardInternalHeaderIfPresent = (headers, req) => {
  const incomingKey = req.headers["x-internal-service"];
  if (incomingKey) {
    headers["x-internal-service"] = incomingKey;
  } else if (req.isInternalService && process.env.INTERNAL_SERVICE_KEY) {
    headers["x-internal-service"] = process.env.INTERNAL_SERVICE_KEY;
  }
  return headers;
};

// --- Tasks CRUD ---
router.post("/", (req, res) => {
  logger.info(`[Gateway] POST /task/tasks`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  });
});

router.get("/", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /task/tasks`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.get("/available", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /task/tasks/available`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/available${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.get("/status", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /task/tasks/status`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/status${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.get("/:taskId", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /task/tasks/${req.params.taskId}`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.put("/:taskId", (req, res) => {
  logger.info(`[Gateway] PUT /task/tasks/${req.params.taskId}`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}`, {
    method: "PUT",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  });
});

router.delete("/:taskId", (req, res) => {
  logger.info(`[Gateway] DELETE /task/tasks/${req.params.taskId}`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}`, {
    method: "DELETE",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
  });
});

// --- Assignments ---
router.post("/assign", (req, res) => {
  logger.info(`[Gateway] POST /task/tasks/assign`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/assign`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  });
});

router.delete("/assign", (req, res) => {
  logger.info(`[Gateway] DELETE /task/tasks/assign`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/assign`, {
    method: "DELETE",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  });
});

router.get("/:taskId/history/assignments", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /task/tasks/${req.params.taskId}/history/assignments`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/history/assignments${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

// --- Status & Completion ---
router.patch("/:taskId/status", (req, res) => {
  logger.info(`[Gateway] PATCH /task/tasks/${req.params.taskId}/status`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/status`, {
    method: "PATCH",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  });
});

router.post("/:taskId/complete", (req, res) => {
  logger.info(`[Gateway] POST /task/tasks/${req.params.taskId}/complete`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/complete`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  });
});

router.get("/:taskId/history/completions", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /task/tasks/${req.params.taskId}/history/completions`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/history/completions${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.post("/:taskId/verify", (req, res) => {
  logger.info(`[Gateway] POST /task/tasks/${req.params.taskId}/verify`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/verify`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  });
});

// --- Candidates ---
router.get("/:taskId/candidates", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /task/tasks/${req.params.taskId}/candidates`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/candidates${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

// --- Auto-create tasks ---
router.post("/auto-create", (req, res) => {
  logger.info(`[Gateway] POST /task/tasks/auto-create`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/auto-create`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  });
});

// --- Service health & logs ---
router.get("/status", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /task/status`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/status${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.get("/logs/:log_type", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /task/logs/${req.params.log_type}`);
  return proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/logs/${req.params.log_type}${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

export default router;
