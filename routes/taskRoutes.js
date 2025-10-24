import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();
const TASK_SERVICE_URL = (process.env.TASK_SERVICE_URL || "").replace(/\/$/, "");
const TASK_SERVICE_NAME = "task-service";

async function routeAuth(req, res, next) {
  try {
    const incomingKey = req.headers["x-internal-service"];
    const configuredKey = process.env.INTERNAL_SERVICE_KEY;

    if (incomingKey) {
      if (configuredKey) {
        if (incomingKey === configuredKey) {
          req.isInternalService = true;
          return next();
        }
      } else {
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

router.get("/status-summary", (req, res) =>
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

router.get("/:taskId/assignments", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/assignments${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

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

router.get("/:taskId/completions", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/completions${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.get("/:taskId/candidates", (req, res) =>
  proxyWithLoadBalancer(res, TASK_SERVICE_NAME, `/tasks/${req.params.taskId}/candidates${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.use(
  "/:taskId/stream",
  createProxyMiddleware({
    target: TASK_SERVICE_URL,
    changeOrigin: true,
    logLevel: "warn",
    selfHandleResponse: false,
    ws: true,
    onProxyReq: (proxyReq, req) => {
      const incomingKey = req.headers["x-internal-service"];
      if (incomingKey) {
        proxyReq.setHeader("x-internal-service", incomingKey);
      } else if (req.isInternalService && process.env.INTERNAL_SERVICE_KEY) {
        proxyReq.setHeader("x-internal-service", process.env.INTERNAL_SERVICE_KEY);
      }
      proxyReq.removeHeader("host");
    },
    pathRewrite: (path, req) => {
      return path.replace(/^\/tasks/, "");
    },
  })
);

export default router;
