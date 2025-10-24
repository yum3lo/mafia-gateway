import express from "express";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { authorize } from "../middleware/authorize.js";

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
    console.error("[Route Auth] Unexpected error:", err);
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
router.post("/", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  })
);

router.get("/", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.get("/available", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/available${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.get("/status", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/status${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.get("/:taskId", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.put("/:taskId", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}`, {
    method: "PUT",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  })
);

router.delete("/:taskId", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}`, {
    method: "DELETE",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
  })
);

// --- Assignments ---
router.post("/assign", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/assign`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  })
);

router.delete("/assign", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/assign`, {
    method: "DELETE",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  })
);

router.get("/:taskId/history/assignments", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/history/assignments${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

// --- Status & Completion ---
router.patch("/:taskId/status", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/status`, {
    method: "PATCH",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  })
);

router.post("/:taskId/complete", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/complete`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  })
);

router.get("/:taskId/history/completions", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/history/completions${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.post("/:taskId/verify", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/verify`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  })
);

// --- Candidates ---
router.get("/:taskId/candidates", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/candidates${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

// --- Auto-create tasks ---
router.post("/auto-create", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/auto-create`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, jsonHeaders()), req),
    body: JSON.stringify(req.body || {}),
  })
);

// --- Service health & logs ---
router.get("/status", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/status${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.get("/logs/:log_type", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/logs/${req.params.log_type}${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

export default router;
