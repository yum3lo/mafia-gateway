import express from "express";
import axios from "axios";
import { proxyRequest } from "../utils/proxyRequest.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();
const USER_MANAGEMENT_URL = process.env.USER_MANAGEMENT_URL;

function flexibleAuth(req, res, next) {
  // check if it's an internal service request
  const internalKey = req.headers["x-internal-service"];
  if (internalKey === process.env.INTERNAL_SERVICE_KEY) {
    req.isInternalService = true;
    return next();
  }
  
  return authorize(req, res, next);
}

// unprotected routes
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

router.post("/auth/validate", flexibleAuth, async (req, res) => {
  try {
    const headers = { "Content-Type": "application/json" };
    
    if (req.headers["x-internal-service"]) {
      headers["X-Internal-Service"] = req.headers["x-internal-service"];
    }
    
    const response = await axios.post(
      `${USER_MANAGEMENT_URL}/auth/validate`,
      req.body,
      { headers }
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

// protected routes
router.get("/users/:id", flexibleAuth, async (req, res) => {
  try {
    const isInternal = req.headers["x-internal-service"] === process.env.INTERNAL_SERVICE_KEY;
    console.log(`[Gateway] GET /users/${req.params.id} - Internal: ${isInternal}`);
    
    const headers = { "Content-Type": "application/json" };
    
    if (req.headers["x-internal-service"]) {
      headers["X-Internal-Service"] = req.headers["x-internal-service"];
    }
    
    const response = await axios.get(`${USER_MANAGEMENT_URL}/users/${req.params.id}`, {
      headers
    });
    
    console.log(`[Gateway] User service responded with status: ${response.status}`);
    res.json(response.data);
  } catch (error) {
    console.error(`[Gateway] Error fetching user:`, error.message);
    res.status(error.response?.status || 500).json(error.response?.data || { status: "error", message: "Server error" });
  }
});

router.get("/users/:id/currency", flexibleAuth, async (req, res) => {
  try {
    const headers = { "Content-Type": "application/json" };
    
    if (req.headers["x-internal-service"]) {
      headers["X-Internal-Service"] = req.headers["x-internal-service"];
    }
    
    const response = await axios.get(`${USER_MANAGEMENT_URL}/users/${req.params.id}/currency`, {
      headers
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { status: "error", message: "Server error" });
  }
});

router.patch("/users/:id/currency/global", flexibleAuth, async (req, res) => {
  try {
    const headers = { "Content-Type": "application/json" };
    
    if (req.headers["x-internal-service"]) {
      headers["X-Internal-Service"] = req.headers["x-internal-service"];
    }
    
    const response = await axios.patch(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency/global`,
      req.body,
      { headers }
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { status: "error", message: "Server error" });
  }
});

router.patch("/users/:id/currency/ingame", flexibleAuth, async (req, res) => {
  try {
    const response = await axios.patch(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency/ingame`,
      req.body,
      {
        headers: {
          "Content-Type": "application/json",
          "X-Internal-Service": req.headers["x-internal-service"]
        }
      }
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || {
      status: "error",
      message: "Server error"
    });
  }
});

router.delete("/users/:id", flexibleAuth, async (req, res) => {
  try {
    const headers = { "Content-Type": "application/json" };
    
    if (req.headers["x-internal-service"]) {
      headers["X-Internal-Service"] = req.headers["x-internal-service"];
    }
    
    const response = await axios.delete(`${USER_MANAGEMENT_URL}/users/${req.params.id}`, {
      headers
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { status: "error", message: "Server error" });
  }
});

router.post("/internal/users/bulk", flexibleAuth, async (req, res) => {
  try {
    const headers = { "Content-Type": "application/json" };
    
    if (req.headers["x-internal-service"]) {
      headers["X-Internal-Service"] = req.headers["x-internal-service"];
    }
    
    const response = await axios.post(
      `${USER_MANAGEMENT_URL}/users/bulk`,
      req.body,
      { headers }
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { status: "error", message: "Server error" });
  }
});

export default router;