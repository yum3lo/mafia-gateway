import express from "express";
import fetch from "node-fetch";

const router = express.Router();
const USER_MANAGEMENT_URL = process.env.USER_MANAGEMENT_URL;

async function proxyRequest(res, targetUrl, options = {}) {
  try {
    const response = await fetch(targetUrl, options);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({
      status: "error",
      message: "User service unavailable",
    });
  }
}

// auth
router.post("/auth/register", (req, res) =>
  proxyRequest(res, `${USER_MANAGEMENT_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.post("/auth/login", (req, res) =>
  proxyRequest(res, `${USER_MANAGEMENT_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.post("/auth/validate", (req, res) =>
  proxyRequest(res, `${USER_MANAGEMENT_URL}/auth/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// users
router.get("/users/:id", (req, res) =>
  proxyRequest(res, `${USER_MANAGEMENT_URL}/users/${req.params.id}`)
);

router.get("/users/:id/currency", (req, res) =>
  proxyRequest(res, `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency`)
);

router.patch("/users/:id/currency/global", (req, res) =>
  proxyRequest(res, `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency/global`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.patch("/users/:id/currency/ingame", (req, res) =>
  proxyRequest(res, `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency/ingame`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.delete("/users/:id", (req, res) =>
  proxyRequest(res, `${USER_MANAGEMENT_URL}/users/${req.params.id}`, { method: "DELETE" })
);

router.post("/users/bulk", (req, res) =>
  proxyRequest(res, `${USER_MANAGEMENT_URL}/users/bulk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// internal
router.post("/internal/users/bulk", (req, res) =>
  proxyRequest(res, `${USER_MANAGEMENT_URL}/users/bulk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

export default router;