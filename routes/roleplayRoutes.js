import express from "express";
import brokerClient from "../utils/brokerClient.js";
import logger from "../utils/logger.js";

const router = express.Router();
const ROLEPLAY_SERVICE_NAME = "roleplay-service";

// --- Announcements endpoints ---

// List lobby announcements
router.get("/lobbies/:lobbyId/announcements", async (req, res) => {
  logger.info(`[Gateway] GET announcements for ${req.params.lobbyId}`);
  try {
    const result = await brokerClient.sendRequest(ROLEPLAY_SERVICE_NAME, "getAnnouncements", {
      lobbyId: req.params.lobbyId
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

// Get a single announcement
router.get("/lobbies/:lobbyId/announcements/:announcementId", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(ROLEPLAY_SERVICE_NAME, "getAnnouncement", {
      lobbyId: req.params.lobbyId,
      announcementId: req.params.announcementId
    });
    res.json(result);
  } catch (error) {
    res.status(404).json({ status: "error", message: "Announcement not found" });
  }
});

// Create announcement
router.post("/lobbies/:lobbyId/announcements", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(ROLEPLAY_SERVICE_NAME, "createAnnouncement", {
      lobbyId: req.params.lobbyId,
      ...req.body
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

// Update announcement
router.put("/lobbies/:lobbyId/announcements/:announcementId", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(ROLEPLAY_SERVICE_NAME, "updateAnnouncement", {
      lobbyId: req.params.lobbyId,
      announcementId: req.params.announcementId,
      ...req.body
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

// Delete an announcement
router.delete("/lobbies/:lobbyId/announcements/:announcementId", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(ROLEPLAY_SERVICE_NAME, "deleteAnnouncement", {
      lobbyId: req.params.lobbyId,
      announcementId: req.params.announcementId
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

export default router;