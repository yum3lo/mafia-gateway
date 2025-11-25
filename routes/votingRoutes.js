import express from "express";
import brokerClient from "../utils/brokerClient.js";
import { cache } from "../middleware/cache.js";
import logger from "../utils/logger.js";

const router = express.Router();
const VOTING_SERVICE_NAME = "voting-service";

router.post("/games/:gameId/votes", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(VOTING_SERVICE_NAME, "castVote", {
      gameId: req.params.gameId,
      ...req.body
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

router.delete("/games/:gameId/votes/:userId", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(VOTING_SERVICE_NAME, "deleteVote", {
      gameId: req.params.gameId,
      userId: req.params.userId,
      ...req.query
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

export default router;