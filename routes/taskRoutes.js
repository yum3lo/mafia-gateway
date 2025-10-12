import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";
import { createProxyMiddleware } from "http-proxy-middleware";

const router = express.Router();
const TASK_SERVICE_URL = (process.env.TASK_SERVICE_URL || "").replace(/\/$/, "");

const jsonHeaders = (extra = {}) => ({
  "Content-Type": "application/json",
  ...extra,
});

router.post("/", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks`, {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body || {}),
  })
);

router.get("/", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks${req._parsedUrl?.search || ""}`)
);

router.get("/available", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/available${req._parsedUrl?.search || ""}`)
);

router.get("/status-summary", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/status${req._parsedUrl?.search || ""}`)
);

router.get("/:taskId", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}${req._parsedUrl?.search || ""}`)
);

router.put("/:taskId", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}`, {
    method: "PUT",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body || {}),
  })
);

router.delete("/:taskId", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}`, {
    method: "DELETE",
    headers: jsonHeaders(),
  })
);

router.post("/assign", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/assign`, {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body || {}),
  })
);

router.delete("/assign", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/assign`, {
    method: "DELETE",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body || {}),
  })
);

router.get("/:taskId/assignments", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}/assignments${req._parsedUrl?.search || ""}`)
);

router.patch("/:taskId/status", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}/status`, {
    method: "PATCH",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body || {}),
  })
);

router.post("/:taskId/complete", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}/complete`, {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body || {}),
  })
);

router.get("/:taskId/completions", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}/completions${req._parsedUrl?.search || ""}`)
);

router.get("/:taskId/candidates", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}/candidates${req._parsedUrl?.search || ""}`)
);

router.use(
  "/:taskId/stream",
  createProxyMiddleware({
    target: TASK_SERVICE_URL,
    changeOrigin: true,
    logLevel: "warn",
    selfHandleResponse: false,
  })
);

export default router;
