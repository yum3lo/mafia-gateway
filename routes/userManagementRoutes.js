import express from "express";
import crypto from "crypto";
import { cache } from "../middleware/cache.js";
import redisClient from "../utils/redisClient.js";
import logger from "../utils/logger.js";
import brokerClient from "../utils/brokerClient.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();
const USER_SERVICE_NAME = "user_management_service";

// helps to create a cache key from token
function getTokenCacheKey(token) {
  // token gets hashed for security
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return `auth:validate:${hash}`;
}

// unprotected routes
router.post("/auth/register", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(USER_SERVICE_NAME, "register", req.body);
    
    if (result.status === "error") {
      logger.warn(`[Gateway] Registration failed: ${result.message}`);
      return res.status(400).json(result);
    }

    logger.debug(`[Gateway] User ${result.userId} registered successfully`);
    res.status(200).json(result);
  } catch (err) {
    logger.error(`[Gateway] Error registering:`, err.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(USER_SERVICE_NAME, "login", req.body);
    
    if (result.status === "error") {
      logger.warn(`[Gateway] Login failed: ${result.message}`);
      return res.status(400).json(result);
    }

    logger.debug(`[Gateway] User ${result.userId} logged in successfully`);
    res.status( 200).json(result);
  } catch (err) {
    logger.error(`[Gateway] Error logging:`, err.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.post("/auth/validate", async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      logger.warn(`[Gateway] No token provided`);
      return res.status(400).json({
        status: "error",
        message: "Token is required"
      });
    }

    // checking cache first
    const cacheKey = getTokenCacheKey(token);
    
    const cached = await redisClient.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));

    // if not, validating with user management service
    const result = await brokerClient.sendRequest(USER_SERVICE_NAME, "validateToken", { token });

    if (result.status === "success") {
      await redisClient.setEx(cacheKey, 3300, JSON.stringify(result));
    }
    
    logger.debug(`[Gateway] Token validated successfully for user ${result.userId}`);
    res.json(result);
  } catch (err) {
    logger.error(`[Gateway] Token validation failed:`, err.result?.data || err.message);
    res.status(401).json({ status: "error", message: "Invalid token" });
  }
});

// protected routes
router.get("/users/:id", authorize, cache('user'), async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(USER_SERVICE_NAME, "getUserById", { userId: req.params.id });
    logger.debug(`[Gateway] User ${req.params.id} successfully`);
    res.json(result);
  } catch (err) {
    logger.error(`[Gateway] Error fetching user:`, err.message);
    res.status(404).json({ status: "error", message: "User not found" });
  }
});

router.get("/users/:id/currency", authorize, cache('currency'), async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(USER_SERVICE_NAME, "getCurrency", { userId: req.params.id });
    logger.debug(`[Gateway] Currency fetched successfully for user ${req.params.id}`);
    res.json(result);
  } catch (err) {
    logger.error(`[Gateway] Error fetching currency:`, err.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

export default router;