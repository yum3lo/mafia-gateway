import express from "express";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { buildHeaders } from "../utils/buildHeaders.js";
import logger from "../utils/logger.js";

const router = express.Router();
const ROLEPLAY_SERVICE_URL = process.env.ROLEPLAY_SERVICE_URL;
const ROLEPLAY_SERVICE_NAME = "roleplay-service";

// --- Announcements endpoints ---

// List lobby announcements
router.get("/lobbies/:lobbyId/announcements", async (req, res) => {
  try {
    logger.info(`[Gateway] GET /roleplay/lobbies/${req.params.lobbyId}/announcements - Fetching announcements`);
    const response = await proxyWithLoadBalancer(
      res,
      ROLEPLAY_SERVICE_NAME,
      `/lobbies/${req.params.lobbyId}/announcements`,
      {
        method: "GET",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
        returnResponse: true,
      }
    );
    logger.debug(`[Gateway] Announcements for lobby ${req.params.lobbyId} fetched successfully`);
  } catch (error) {
    logger.error(`[Gateway] Error fetching announcements for lobby ${req.params.lobbyId}:`, error.message);
  }
});

// Get a single announcement
router.get("/lobbies/:lobbyId/announcements/:announcementId", async (req, res) => {
  try {
    logger.debug(`[Gateway] GET /roleplay/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId} - Fetching single announcement`);
    await proxyWithLoadBalancer(
      res,
      ROLEPLAY_SERVICE_NAME,
      `/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId}`,
      {
        method: "GET",
        headers: buildHeaders(req),
      }
    );
    logger.debug(`[Gateway] Announcement ${req.params.announcementId} from lobby ${req.params.lobbyId} fetched successfully`);
  } catch (error) {
    logger.error(`[Gateway] Error fetching announcement ${req.params.announcementId}:`, error.message);
  }
});

// Create announcement
router.post("/lobbies/:lobbyId/announcements", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /roleplay/lobbies/${req.params.lobbyId}/announcements - Creating announcement`);
    await proxyWithLoadBalancer(
      res,
      ROLEPLAY_SERVICE_NAME,
      `/lobbies/${req.params.lobbyId}/announcements`,
      {
        method: "POST",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
        body: JSON.stringify(req.body),
      }
    );
    logger.info(`[Gateway] Announcement created in lobby ${req.params.lobbyId}`);
  } catch (error) {
    logger.error(`[Gateway] Error creating announcement in lobby ${req.params.lobbyId}:`, error.message);
  }
});

// Update announcement
router.put("/lobbies/:lobbyId/announcements/:announcementId", async (req, res) => {
  try {
    logger.info(`[Gateway] PUT /roleplay/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId} - Updating announcement`);
    await proxyWithLoadBalancer(
      res,
      ROLEPLAY_SERVICE_NAME,
      `/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId}`,
      {
        method: "PUT",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
        body: JSON.stringify(req.body),
      }
    );
    logger.info(`[Gateway] Announcement ${req.params.announcementId} updated in lobby ${req.params.lobbyId}`);
  } catch (error) {
    logger.error(`[Gateway] Error updating announcement ${req.params.announcementId}:`, error.message);
  }
});

// Delete an announcement
router.delete("/lobbies/:lobbyId/announcements/:announcementId", async (req, res) => {
  try {
    logger.info(`[Gateway] DELETE /roleplay/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId} - Deleting announcement`);
    await proxyWithLoadBalancer(
      res,
      ROLEPLAY_SERVICE_NAME,
      `/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId}`,
      {
        method: "DELETE",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
      }
    );
    logger.info(`[Gateway] Announcement ${req.params.announcementId} deleted from lobby ${req.params.lobbyId}`);
  } catch (error) {
    logger.error(`[Gateway] Error deleting announcement ${req.params.announcementId}:`, error.message);
  }
});

// Delete all announcements for a lobby
router.delete("/lobbies/:lobbyId/announcements", async (req, res) => {
  try {
    logger.info(`[Gateway] DELETE /roleplay/lobbies/${req.params.lobbyId}/announcements - Deleting all announcements`);
    await proxyWithLoadBalancer(
      res,
      ROLEPLAY_SERVICE_NAME,
      `/lobbies/${req.params.lobbyId}/announcements`,
      {
        method: "DELETE",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
      }
    );
    logger.info(`[Gateway] All announcements deleted for lobby ${req.params.lobbyId}`);
  } catch (error) {
    logger.error(`[Gateway] Error deleting all announcements for lobby ${req.params.lobbyId}:`, error.message);
  }
});

// --- Roles ---

// Assign roles to a list of players
router.post("/roles", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /roleplay/roles - Assigning roles to players: ${req.body.players}`);
    await proxyWithLoadBalancer(
      res,
      ROLEPLAY_SERVICE_NAME,
      `/roles`,
      {
        method: "POST",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
        body: JSON.stringify(req.body),
      }
    );
    logger.info(`[Gateway] Roles assigned successfully to players`);
  } catch (error) {
    logger.error(`[Gateway] Error assigning roles:`, error.message);
  }
});



export default router;