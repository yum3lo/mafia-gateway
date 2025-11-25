import express from "express";
import { cache } from "../middleware/cache.js";
import { invalidateCache } from "../utils/cacheInvalidation.js";
import logger from "../utils/logger.js";
import brokerClient from "../utils/brokerClient.js";

const router = express.Router();
const GAME_SERVICE_NAME = "game_service";

// game control
router.post("/create", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(GAME_SERVICE_NAME, "createGame", req.body);
    logger.debug(`[Gateway] Game created successfully`);
    res.status(result.status === "error" ? 400 : 201).json(result);
  } catch (err) {
    logger.error(`[Gateway] Error creating game:`, err.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(GAME_SERVICE_NAME, "listGames", {});
    logger.debug(`[Gateway] Games listed successfully`);
    res.json(result);
  } catch (err) {
    logger.error(`[Gateway] Error listing games:`, err.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.get("/:id", cache('game'), async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(GAME_SERVICE_NAME, "getGame", { gameId: req.params.id });
    logger.debug(`[Gateway] Game fetched successfully`);
    res.json(result);
  } catch (err) {
    logger.error(`[Gateway] Error fetching game:`, err.message);
    res.status(404).json({ status: "error", message: "Game not found" });
  }
});

router.post("/join", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(GAME_SERVICE_NAME, "joinGameByCode", req.body);

    if (result.gameId) {
      await invalidateCache(`/game/${result.gameId}*`);
    }
    
    logger.info(`[Gateway] User ${req.body.userId} joined game successfully`);
    res.status(result.status === "error" ? 400 : 200).json(result);
  } catch (error) {
    logger.error(`[Gateway] Error joining game:`, error.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.post("/:gameId/join", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(GAME_SERVICE_NAME, "joinGameById", { 
      gameId: req.params.gameId, 
      ...req.body 
    });

    if (result.gameId) {
      await invalidateCache(`/game/${result.gameId}*`);
    }
    
    logger.info(`[Gateway] User ${req.body.userId} joined game ${req.params.gameId} successfully`);
    res.status(result.status === "error" ? 400 : 200).json(result);
  } catch (error) {
    logger.error(`[Gateway] Error joining game by ID:`, error.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.post("/:id/leave", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(GAME_SERVICE_NAME, "leaveGame", {
      gameId: req.params.id,
      userId: req.body.userId
    });
    
    logger.debug(`[Gateway] User ${req.body.userId} left game ${req.params.id} successfully`);
    logger.debug(`[Gateway] Invalidating cache for game ${req.params.id}`);
    await invalidateCache(`/game/${req.params.id}*`);
    res.json(result);
  } catch (error) {
    logger.error(`[Gateway] Error leaving game:`, error.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.post("/:id/start", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(GAME_SERVICE_NAME, "startGame", {
      gameId: req.params.id,
      hostUserId: req.body.hostUserId
    });
    
    logger.info(`[Gateway] Game ${req.params.id} started successfully`);
    logger.debug(`[Gateway] Invalidating cache for game ${req.params.id}`);
    await invalidateCache(`/game/${req.params.id}*`);
    res.json(result);
  } catch (error) {
    logger.error(`[Gateway] Error starting game:`, error.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.patch("/:id/end", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(GAME_SERVICE_NAME, "endGame", {
      gameId: req.params.id,
      winCondition: req.body.winCondition
    });
    
    logger.info(`[Gateway] Game ${req.params.id} ended successfully`);
    logger.debug(`[Gateway] Invalidating cache for game ${req.params.id}`);
    await invalidateCache(`/game/${req.params.id}*`);
    res.json(result);
  } catch (error) {
    logger.error(`[Gateway] Error ending game:`, error.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(GAME_SERVICE_NAME, "deleteGame", {
      gameId: req.params.id
    });
    
    logger.info(`[Gateway] Game ${req.params.id} deleted`);
    await invalidateCache(`/game/${req.params.id}*`);
    res.json(result);
  } catch (error) {
    logger.error(`[Gateway] Error deleting game:`, error.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

// player
router.get("/:gameId/players/:userId", cache('game'), async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(GAME_SERVICE_NAME, "getPlayer", {
      gameId: req.params.gameId,
      userId: req.params.userId
    });
    logger.info(`[Gateway] Player ${req.body.userId} fetched successfully`);
    res.json(result);
  } catch (err) {
    logger.error(`[Gateway] Error fetching player:`, error.message);
    res.status(404).json({ status: "error", message: "Player not found" });
  }
});

export default router;