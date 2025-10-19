import express from "express";
import axios from "axios";
import crypto from "crypto";
import { proxyRequest } from "../utils/proxyRequest.js";
import { flexibleAuth } from "../middleware/flexibleAuth.js";
import { cache } from "../middleware/cache.js";
import { buildHeaders } from "../utils/buildHeaders.js";
import redisClient from "../utils/redisClient.js";
import { invalidateCache } from "../utils/cacheInvalidation.js";
import logger from "../utils/logger.js";

const router = express.Router();
const USER_MANAGEMENT_URL = process.env.USER_MANAGEMENT_URL;
const CHARACTER_SERVICE_URL = process.env.CHARACTER_SERVICE_URL;

// helps to create a cache key from token
function getTokenCacheKey(token) {
  // token gets hashed for security
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return `auth:validate:${hash}`;
}

// unprotected routes
router.post("/auth/register", async (req, res) => {
  logger.info(`[Gateway] POST /auth/register - email: ${req.body.email}, username: ${req.body.username}`);
  try {
    const userResponse = await axios.post(
      `${USER_MANAGEMENT_URL}/auth/register`,
      req.body,
      { headers: { "Content-Type": "application/json" } }
    );

    const data = userResponse.data;
    if (data.status !== "success" || !data.userId) {
      logger.warn(`[Gateway] User registration failed before character creation`);
      return res.status(400).json(data);
    }

    const baseCharacter = {
      userId: data.userId,
      assets: {
        hair: "black_straight",
        coat: "red_jacket",
        accessory: null,
        face: "neutral",
        pants: "blue_jeans"
      },
      slots: {
        hair_accessory: null,
        jewelry: null,
        shoes: "sneakers"
      },
      currencyType: "global",
      globalCurrency: 0,
      currencySpent: 0
    };

    try {
      const charRes = await axios.post(`${CHARACTER_SERVICE_URL}/characters`, baseCharacter, {
        headers: { "Content-Type": "application/json" },
      });
      logger.info(`[Gateway] Default character created for ${data.userId}`);
      data.character = charRes.data;
    } catch (err) {
      logger.error(`[Gateway] Failed to create character for ${data.userId}:`, err.message);
      data.character = { status: "warning", message: "Character creation failed" };
    }

    res.json(data);
  } catch (err) {
    logger.error(`[Gateway] Error in registration chain:`, err.message);
    res.status(err.response?.status || 500).json(err.response?.data || { status: "error", message: "Server error" });
  }
});

router.post("/auth/login", (req, res) => {
  logger.info(`[Gateway] POST /auth/login - username: ${req.body.username}`);
  return proxyRequest(res, `${USER_MANAGEMENT_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  }, "user-management");
});

router.post("/auth/validate", flexibleAuth, async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      logger.warn(`[Gateway] Token validation failed - no token provided`);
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
        logger.debug(`[Gateway] Token validation cache HIT`);
        return res.json(JSON.parse(cachedData));
      }
      logger.debug(`[Gateway] Token validation cache MISS`);
    } catch (cacheErr) {
      logger.error(`[Gateway] Cache read error during token validation:`, cacheErr);
    }

    // if not cached -> validating with user management service
    logger.debug(`[Gateway] Validating token with user management service`);
    const response = await axios.post(
      `${USER_MANAGEMENT_URL}/auth/validate`,
      req.body,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );

    // caching the validation result, TTL (55 min) is less than token expiry (60 min)
    const TTL = 55 * 60;
    try {
      await redisClient.setEx(cacheKey, TTL, JSON.stringify(response.data));
      logger.debug(`[Gateway] Cached token validation for ${TTL}s`);
    } catch (cacheErr) {
      logger.error(`[Gateway] Cache write error during token validation:`, cacheErr);
    }

    logger.debug(`[Gateway] Token validated successfully for user: ${response.data.userId}`);
    res.json(response.data);
  } catch (error) {
    logger.error(`[Gateway] Token validation failed:`, error.response?.data || error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

// protected routes
router.get("/users/:id", flexibleAuth, cache('user'), async (req, res) => {
  try {
    const isInternal = req.headers["x-internal-service"] === process.env.INTERNAL_SERVICE_KEY;
    logger.debug(`[Gateway] GET /users/${req.params.id} - Internal: ${isInternal}`);
    
    const response = await axios.get(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}`,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );
    
    logger.debug(`[Gateway] User fetched: ${req.params.id} (${response.data.username || 'unknown'})`);
    res.json(response.data);
  } catch (error) {
    logger.error(`[Gateway] Error fetching user ${req.params.id}:`, error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.get("/users/:id/currency", flexibleAuth, cache('currency'), async (req, res) => {
  try {
    logger.debug(`[Gateway] GET /users/${req.params.id}/currency`);
    const response = await axios.get(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency`,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );
    
    logger.debug(`[Gateway] Currency fetched for ${req.params.id}: global=${response.data.globalCurrency}, in-game=${response.data.inGameCurrency}`);
    res.json(response.data);
  } catch (error) {
    logger.error(`[Gateway] Error fetching currency for ${req.params.id}:`, error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.patch("/users/:id/currency/global", flexibleAuth, async (req, res) => {
  try {
    logger.info(`[Gateway] PATCH /users/${req.params.id}/currency/global - operation: ${req.body.operation}, amount: ${req.body.amount}`);
    const response = await axios.patch(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency/global`,
      req.body,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );
    
    logger.info(`[Gateway] Global currency updated for ${req.params.id}`);
    await invalidateCache(`/users/${req.params.id}*`);
    
    res.json(response.data);
  } catch (error) {
    logger.error(`[Gateway] Error updating global currency for ${req.params.id}:`, error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.patch("/users/:id/currency/ingame", flexibleAuth, async (req, res) => {
  try {
    logger.info(`[Gateway] PATCH /users/${req.params.id}/currency/ingame - operation: ${req.body.operation}, amount: ${req.body.amount}`);
    const response = await axios.patch(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}/currency/ingame`,
      req.body,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );

    logger.info(`[Gateway] In-game currency updated for ${req.params.id}`);
    await invalidateCache(`/users/${req.params.id}*`);
    
    res.json(response.data);
  } catch (error) {
    logger.error(`[Gateway] Error updating in-game currency for ${req.params.id}:`, error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.delete("/users/:id", flexibleAuth, async (req, res) => {
  try {
    logger.info(`[Gateway] DELETE /users/${req.params.id}`);
    const response = await axios.delete(
      `${USER_MANAGEMENT_URL}/users/${req.params.id}`,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );

    logger.info(`[Gateway] User ${req.params.id} deleted successfully`);
    await invalidateCache(`/users/${req.params.id}*`);
    await invalidateCache(`/internal/users/bulk`);
    
    res.json(response.data);
  } catch (error) {
    logger.error(`[Gateway] Error deleting user ${req.params.id}:`, error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.post("/internal/users/bulk", flexibleAuth, async (req, res) => {
  try {
    logger.debug(`[Gateway] POST /internal/users/bulk - requesting ${req.body.userIds?.length || 0} users`);
    const response = await axios.post(
      `${USER_MANAGEMENT_URL}/users/bulk`,
      req.body,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );
    
    logger.debug(`[Gateway] Bulk users fetched: ${response.data.totalFound}/${response.data.totalRequested}`);
    res.json(response.data);
  } catch (error) {
    logger.error(`[Gateway] Error fetching bulk users:`, error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

export default router;