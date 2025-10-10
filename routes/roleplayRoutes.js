import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";

const router = express.Router();
const ROLEPLAY_SERVICE_URL = process.env.ROLEPLAY_SERVICE_URL;

// --- Announcements endpoints ---
// list lobby announcements
router.get("/lobbies/:lobbyId/announcements", (req, res) =>
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements`)
);

// Get a single announcement
router.get("/lobbies/:lobbyId/announcements/:announcementId", (req, res) =>
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId}`)
);

// Create announcement
router.post("/lobbies/:lobbyId/announcements", (req, res) =>
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// Update announcement
router.put("/lobbies/:lobbyId/announcements/:announcementId", (req, res) =>
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// Delete an announcement
router.delete("/lobbies/:lobbyId/announcements/:announcementId", (req, res) =>
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId}`, {
    method: "DELETE",
  })
);

// Delete all announcements for a lobby
router.delete("/lobbies/:lobbyId/announcements", (req, res) =>
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements`, {
    method: "DELETE",
  })
);

// --- Roles ---
// Assign roles to a list of players
router.get("/roles", (req, res) =>
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/roles`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

export default router;
