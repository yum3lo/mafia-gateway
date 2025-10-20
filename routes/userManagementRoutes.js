import express from "express";
import crypto from "crypto";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { flexibleAuth } from "../middleware/flexibleAuth.js";
import { cache } from "../middleware/cache.js";
import { buildHeaders } from "../utils/buildHeaders.js";
import redisClient from "../utils/redisClient.js";
import { invalidateCache } from "../utils/cacheInvalidation.js";
import logger from "../utils/logger.js";

const router = express.Router();
const CHARACTER_SERVICE_URL = process.env.CHARACTER_SERVICE_URL;
const USER_SERVICE_NAME = "user_management_service";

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
    const userResponse = await proxyWithLoadBalancer(
      null,
      USER_SERVICE_NAME,
      "/auth/register",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
        returnResponse: true
      }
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
      const charRes = await proxyWithLoadBalancer(
        null,
        "character_service",
        "/characters",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(baseCharacter),
          returnResponse: true
        }
      );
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
  return proxyWithLoadBalancer(res, USER_SERVICE_NAME, "/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  });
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
    const response = await proxyWithLoadBalancer(
      null,
      USER_SERVICE_NAME,
      "/auth/validate",
      {
        method: "POST",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
        body: JSON.stringify(req.body),
        returnResponse: true
      }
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
router.get("/users/:id", flexibleAuth, cache('user'), (req, res) => {
  logger.debug(`[Gateway] GET /users/${req.params.id}`);
  return proxyWithLoadBalancer(res, USER_SERVICE_NAME, `/users/${req.params.id}`, {
    headers: buildHeaders(req, { "Content-Type": "application/json" })
  });
});

router.get("/users/:id/currency", flexibleAuth, cache('currency'), (req, res) => {
  logger.debug(`[Gateway] GET /users/${req.params.id}/currency`);
  return proxyWithLoadBalancer(res, USER_SERVICE_NAME, `/users/${req.params.id}/currency`, {
    headers: buildHeaders(req, { "Content-Type": "application/json" })
  });
});

router.patch("/users/:id/currency/global", flexibleAuth, async (req, res) => {
  try {
    logger.info(`[Gateway] PATCH /users/${req.params.id}/currency/global - operation: ${req.body.operation}, amount: ${req.body.amount}`);
    
    await proxyWithLoadBalancer(res, USER_SERVICE_NAME, `/users/${req.params.id}/currency/global`, {
      method: "PATCH",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body)
    });
    
    logger.info(`[Gateway] Global currency updated for ${req.params.id}`);
    await invalidateCache(`/users/${req.params.id}*`);
  } catch (error) {
    logger.error(`[Gateway] Error updating global currency for ${req.params.id}:`, error.message);
  }
});

router.patch("/users/:id/currency/ingame", flexibleAuth, async (req, res) => {
  try {
    logger.info(`[Gateway] PATCH /users/${req.params.id}/currency/ingame - operation: ${req.body.operation}, amount: ${req.body.amount}`);
    
    await proxyWithLoadBalancer(res, USER_SERVICE_NAME, `/users/${req.params.id}/currency/ingame`, {
      method: "PATCH",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body)
    });

    logger.info(`[Gateway] In-game currency updated for ${req.params.id}`);
    await invalidateCache(`/users/${req.params.id}*`);
  } catch (error) {
    logger.error(`[Gateway] Error updating in-game currency for ${req.params.id}:`, error.message);
  }
});

router.delete("/users/:id", flexibleAuth, async (req, res) => {
  try {
    logger.info(`[Gateway] DELETE /users/${req.params.id}`);
    
    await proxyWithLoadBalancer(res, USER_SERVICE_NAME, `/users/${req.params.id}`, {
      method: "DELETE",
      headers: buildHeaders(req, { "Content-Type": "application/json" })
    });

    logger.info(`[Gateway] User ${req.params.id} deleted successfully`);
    await invalidateCache(`/users/${req.params.id}*`);
    await invalidateCache(`/internal/users/bulk`);
  } catch (error) {
    logger.error(`[Gateway] Error deleting user ${req.params.id}:`, error.message);
  }
});

router.post("/internal/users/bulk", flexibleAuth, (req, res) => {
  logger.debug(`[Gateway] POST /internal/users/bulk - requesting ${req.body.userIds?.length || 0} users`);
  return proxyWithLoadBalancer(res, USER_SERVICE_NAME, "/users/bulk", {
    method: "POST",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body)
  });
});

export default router;