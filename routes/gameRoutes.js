import express from "express";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { cache } from "../middleware/cache.js";
import { buildHeaders } from "../utils/buildHeaders.js";
import { invalidateCache } from "../utils/cacheInvalidation.js";
import logger from "../utils/logger.js";

const router = express.Router();
const GAME_SERVICE_NAME = "game_service";

// game control
router.post("/create", (req, res) => {
  logger.debug(`[Gateway] POST /game/create - hostUserId: ${req.body.hostUserId}`);
  return proxyWithLoadBalancer(res, GAME_SERVICE_NAME, "/games/create", {
    method: "POST",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body),
  });
});

router.get("/", (req, res) => {
  logger.debug(`[Gateway] GET /game - Fetching game list`);
  return proxyWithLoadBalancer(res, GAME_SERVICE_NAME, "/games", {
    headers: buildHeaders(req)
  });
});

router.get("/:id", cache('game'), (req, res) => {
  logger.debug(`[Gateway] GET /game/${req.params.id}`);
  return proxyWithLoadBalancer(res, GAME_SERVICE_NAME, `/games/${req.params.id}`, {
    headers: buildHeaders(req)
  });
});

router.post("/join", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /game/join - userId: ${req.body.userId}, gameCode: ${req.body.gameCode}`);
    
    const response = await proxyWithLoadBalancer(
      res, 
      GAME_SERVICE_NAME, 
      "/games/join",
      {
        method: "POST",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
        body: JSON.stringify(req.body),
        returnResponse: true
      }
    );
    
    if (response.data.gameId) {
      logger.debug(`[Gateway] Invalidating cache for game: ${response.data.gameId}`);
      await invalidateCache(`/game/${response.data.gameId}*`);
      await invalidateCache(`/game/${response.data.gameId}`);
    }
    
    logger.info(`[Gateway] User ${req.body.userId} joined game successfully`);
    res.status(response.status).json(response.data);
  } catch (error) {
    logger.error(`[Gateway] Error joining game:`, error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.post("/:gameId/join", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /game/${req.params.gameId}/join - userId: ${req.body.userId}`);
    
    const response = await proxyWithLoadBalancer(
      res,
      GAME_SERVICE_NAME,
      `/games/${req.params.gameId}/join`,
      {
        method: "POST",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
        body: JSON.stringify(req.body),
        returnResponse: true
      }
    );
    
    if (response.data.gameId) {
      logger.debug(`[Gateway] Invalidating cache for game: ${response.data.gameId}`);
      await invalidateCache(`/game/${response.data.gameId}*`);
      await invalidateCache(`/game/${response.data.gameId}`);
    }
    
    logger.info(`[Gateway] User ${req.body.userId} joined game ${req.params.gameId}`);
    res.status(response.status).json(response.data);
  } catch (error) {
    logger.error(`[Gateway] Error joining game by ID:`, error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.post("/:id/leave", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /game/${req.params.id}/leave - userId: ${req.body.userId}`);
    
    await proxyWithLoadBalancer(res, GAME_SERVICE_NAME, `/games/${req.params.id}/leave`, {
      method: "POST",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    
    logger.debug(`[Gateway] Invalidating cache for game ${req.params.id}`);
    await invalidateCache(`/game/${req.params.id}*`);
  } catch (error) {
    logger.error(`[Gateway] Error in leave game:`, error.message);
  }
});

router.post("/:id/start", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /game/${req.params.id}/start - hostUserId: ${req.body.hostUserId}`);
    
    await proxyWithLoadBalancer(res, GAME_SERVICE_NAME, `/games/${req.params.id}/start`, {
      method: "POST",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    
    logger.info(`[Gateway] Game ${req.params.id} started successfully`);
    logger.debug(`[Gateway] Invalidating cache for game ${req.params.id}`);
    await invalidateCache(`/game/${req.params.id}*`);
  } catch (error) {
    logger.error(`[Gateway] Error starting game:`, error.message);
  }
});

router.patch("/:id/end", async (req, res) => {
  try {
    logger.info(`[Gateway] PATCH /game/${req.params.id}/end - winCondition: ${req.body.winCondition}`);
    
    await proxyWithLoadBalancer(res, GAME_SERVICE_NAME, `/games/${req.params.id}/end`, {
      method: "PATCH",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    
    logger.info(`[Gateway] Game ${req.params.id} ended`);
    await invalidateCache(`/game/${req.params.id}*`);
  } catch (error) {
    logger.error(`[Gateway] Error ending game:`, error.message);
  }
});

router.delete("/:id", async (req, res) => {
  try {
    logger.info(`[Gateway] DELETE /game/${req.params.id}`);
    
    await proxyWithLoadBalancer(res, GAME_SERVICE_NAME, `/games/${req.params.id}`, {
      method: "DELETE",
      headers: buildHeaders(req)
    });
    
    logger.info(`[Gateway] Game ${req.params.id} deleted`);
    await invalidateCache(`/game/${req.params.id}*`);
  } catch (error) {
    logger.error(`[Gateway] Error deleting game:`, error.message);
  }
});

// phase
router.patch("/:id/phase", async (req, res) => {
  try {
    logger.info(`[Gateway] PATCH /game/${req.params.id}/phase - newPhase: ${req.body.newPhase}`);
    
    await proxyWithLoadBalancer(res, GAME_SERVICE_NAME, `/games/${req.params.id}/phase`, {
      method: "PATCH",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    
    logger.debug(`[Gateway] Phase updated for game ${req.params.id}`);
    await invalidateCache(`/game/${req.params.id}/phase`);
    await invalidateCache(`/game/${req.params.id}`);
  } catch (error) {
    logger.error(`[Gateway] Error updating phase:`, error.message);
  }
});

// broadcast event
router.get("/:id/phase", (req, res) => {
  logger.debug(`[Gateway] GET /game/${req.params.id}/phase`);
  return proxyWithLoadBalancer(res, GAME_SERVICE_NAME, `/games/${req.params.id}/phase`, {
    headers: buildHeaders(req)
  });
});

// player
router.get("/:gameId/players/:userId", cache('game'), (req, res) => {
  logger.debug(`[Gateway] GET /game/${req.params.gameId}/players/${req.params.userId}`);
  return proxyWithLoadBalancer(
    res,
    GAME_SERVICE_NAME,
    `/games/${req.params.gameId}/players/${req.params.userId}`,
    {
      headers: buildHeaders(req)
    }
  );
});

router.patch("/:gameId/players/:userId/status", async (req, res) => {
  try {
    logger.info(`[Gateway] PATCH /game/${req.params.gameId}/players/${req.params.userId}/status - isAlive: ${req.body.isAlive}`);
    
    await proxyWithLoadBalancer(
      res,
      GAME_SERVICE_NAME,
      `/games/${req.params.gameId}/players/${req.params.userId}/status`,
      {
        method: "PATCH",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
        body: JSON.stringify(req.body),
      }
    );
    
    logger.debug(`[Gateway] Player status updated for ${req.params.userId} in game ${req.params.gameId}`);
    await invalidateCache(`/game/${req.params.gameId}/players/${req.params.userId}`);
    await invalidateCache(`/game/${req.params.gameId}`);
  } catch (error) {
    logger.error(`[Gateway] Error updating player status:`, error.message);
  }
});

export default router;