import express from "express";
import axios from "axios";
import crypto from "crypto";
import { proxyRequest } from "../utils/proxyRequest.js";
import { flexibleAuth } from "../middleware/flexibleAuth.js";
import { cache } from "../middleware/cache.js";
import { buildHeaders } from "../utils/buildHeaders.js";
import redisClient from "../utils/redisClient.js";
import { invalidateCache } from "../utils/cacheInvalidation.js";

const router = express.Router();
const USER_MANAGEMENT_URL = process.env.USER_MANAGEMENT_URL;

// helps to create a cache key from token
function getTokenCacheKey(token) {
  // token gets hashed for security
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return `auth:validate:${hash}`;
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
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({
        status: "error",
        message: "Token is required"
      });
    }

    // checking cache first
    const cacheKey = getTokenCacheKey(token);
    try {
      const cachedData = await redisClient.get(cacheKey);
      if (cachedData) {
        console.log(`[Cache] HIT for token validation`);
        return res.json(JSON.parse(cachedData));
      }
      console.log(`[Cache] MISS for token validation`);
    } catch (cacheErr) {
      console.error("Cache read error:", cacheErr);
    }

    // if not cached -> validating with user management service
    const response = await axios.post(
      `${USER_MANAGEMENT_URL}/auth/validate`,
      req.body,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );

    // caching the validation result, TTL (55 min) is less than token expiry (60 min)
    // so cache expires before token
    const TTL = 55 * 60;
    try {
      await redisClient.setEx(cacheKey, TTL, JSON.stringify(response.data));
      console.log(`[Cache] Cached token validation for ${TTL}s`);
    } catch (cacheErr) {
      console.error("Cache write error:", cacheErr);
    }

    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

// protected routes
router.get("/users/:id", flexibleAuth, cache('user'), async (req, res) => {
  try {
    const isInternal = req.headers["x-internal-service"] === process.env.INTERNAL_SERVICE_KEY;
    console.log(`[Gateway] GET /users/${req.params.id} - Internal: ${isInternal}`);
    
    const response = await axios.get(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}`,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );
    
    console.log(`[Gateway] User service responded with status: ${response.status}`);
    res.json(response.data);
  } catch (error) {
    console.error(`[Gateway] Error fetching user:`, error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.get("/users/:id/currency", flexibleAuth, cache('currency'), async (req, res) => {
  try {
    const response = await axios.get(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency`,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.patch("/users/:id/currency/global", flexibleAuth, async (req, res) => {
  try {
    const response = await axios.patch(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency/global`,
      req.body,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );
    // invalidating currency and user cache after update
    await invalidateCache(`/users/${req.params.id}*`);
    
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.patch("/users/:id/currency/ingame", flexibleAuth, async (req, res) => {
  try {
    const response = await axios.patch(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency/ingame`,
      req.body,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );

    await invalidateCache(`/users/${req.params.id}*`);
    
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.delete("/users/:id", flexibleAuth, async (req, res) => {
  try {
    const response = await axios.delete(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}`,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );

    await invalidateCache(`/users/${req.params.id}*`);
    await invalidateCache(`/internal/users/bulk`);
    
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.post("/internal/users/bulk", flexibleAuth, async (req, res) => {
  try {
    const response = await axios.post(
      `${USER_MANAGEMENT_URL}/users/bulk`,
      req.body,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

export default router;