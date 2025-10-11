import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";
import { createProxyMiddleware } from "http-proxy-middleware";

const router = express.Router();
const TASK_SERVICE_URL = process.env.TASK_SERVICE_URL;

const jsonHeaders = (extra = {}) => ({
  "Content-Type": "application/json",
  "Host": "localhost",
  ...extra,
});

// List & Create tasks
router.get("/tasks", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks${req._parsedUrl?.search || ""}`, {
    headers: jsonHeaders(),
  })
);

router.post("/tasks", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks`, {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body),
  })
);

router.get("/tasks/available", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/available${req._parsedUrl?.search || ""}`, {
    headers: jsonHeaders(),
  })
);

router.get("/tasks/status-summary", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/status-summary${req._parsedUrl?.search || ""}`, {
    headers: jsonHeaders(),
  })
);

// Task detail (retrieve, update, delete)
router.get("/tasks/:taskId", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}${req._parsedUrl?.search || ""}`, {
    headers: jsonHeaders(),
  })
);

router.put("/tasks/:taskId", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}`, {
    method: "PUT",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body),
  })
);

router.delete("/tasks/:taskId", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}`, {
    method: "DELETE",
    headers: jsonHeaders(),
  })
);

router.post("/tasks/assignments", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/assignments`, {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body),
  })
);

router.delete("/tasks/assignments", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/assignments`, {
    method: "DELETE",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body),
  })
);

router.get("/tasks/:taskId/assignments", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}/assignments${req._parsedUrl?.search || ""}`, {
    headers: jsonHeaders(),
  })
);

router.patch("/tasks/:taskId/status", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}/status`, {
    method: "PATCH",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body || {}),
  })
);

router.post("/tasks/:taskId/complete", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}/complete`, {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify(req.body || {}),
  })
);

router.get("/tasks/:taskId/completions", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}/completions${req._parsedUrl?.search || ""}`, {
    headers: jsonHeaders(),
  })
);

router.get("/tasks/:taskId/candidates", (req, res) =>
  proxyRequest(res, `${TASK_SERVICE_URL}/tasks/${req.params.taskId}/candidates${req._parsedUrl?.search || ""}`, {
    headers: jsonHeaders(),
  })
);

router.use(
  "/tasks/:taskId/stream",
  createProxyMiddleware({
    target: TASK_SERVICE_URL,
    changeOrigin: true,
    logLevel: "warn",
    selfHandleResponse: false,
  })
);

export default router;
