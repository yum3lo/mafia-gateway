import express from "express";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { authorize } from "../middleware/authorize.js";
import logger from "../utils/logger.js";
import { cache } from "../middleware/cache.js";

const router = express.Router();
const VOTING_SERVICE_NAME = "voting-service";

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
    logger.error(`[Gateway] Unauthorized access: ${err.message}`);
    return res.status(401).json({ status: "error", message: "Unauthorized" });
  }
}

router.use(routeAuth);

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

// --- Round Routes ---
router.post("/games/:gameId/rounds", (req, res) => {
  logger.info(`[Gateway] POST /voting/games/${req.params.gameId}/rounds`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/rounds`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, { "Content-Type": "application/json" }), req),
    body: JSON.stringify(req.body),
  });
});

router.get("/games/:gameId/rounds", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /voting/games/${req.params.gameId}/rounds`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/rounds${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.get("/games/:gameId/rounds/active", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /voting/games/${req.params.gameId}/rounds/active`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/rounds/active`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.patch("/games/:gameId/rounds/:roundId/close", (req, res) => {
  logger.info(`[Gateway] PATCH /voting/games/${req.params.gameId}/rounds/${req.params.roundId}/close`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/rounds/${req.params.roundId}/close`, {
    method: "PATCH",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, { "Content-Type": "application/json" }), req),
    body: JSON.stringify(req.body || {}),
  });
});

router.get("/games/:gameId/rounds/:roundId/results", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /voting/games/${req.params.gameId}/rounds/${req.params.roundId}/results`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/rounds/${req.params.roundId}/results`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.get("/games/:gameId/rounds/logs", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /voting/games/${req.params.gameId}/rounds/logs`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/rounds/logs`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

// --- Vote Routes ---
router.post("/games/:gameId/votes", (req, res) => {
  logger.info(`[Gateway] POST /voting/games/${req.params.gameId}/votes`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/votes`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, { "Content-Type": "application/json" }), req),
    body: JSON.stringify(req.body),
  });
});

router.get("/games/:gameId/votes", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /voting/games/${req.params.gameId}/votes`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/votes${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.get("/games/:gameId/votes/:userId", cache('user'), (req, res) => {
  logger.info(`[Gateway] GET /voting/games/${req.params.gameId}/votes/${req.params.userId}`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/votes/${req.params.userId}${req._parsedUrl?.search || ""}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.delete("/games/:gameId/votes/:userId", (req, res) => {
  logger.info(`[Gateway] DELETE /voting/games/${req.params.gameId}/votes/${req.params.userId}`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/votes/${req.params.userId}${req._parsedUrl?.search || ""}`, {
    method: "DELETE",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

// --- Service / Logs ---
router.get("/status", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /voting/status`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/status`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

router.get("/logs/:logType", cache('game'), (req, res) => {
  logger.info(`[Gateway] GET /voting/logs/${req.params.logType}`);
  return proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/logs/${req.params.logType}`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  });
});

export default router;
