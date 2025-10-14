import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";
import { buildHeaders } from "../utils/buildHeaders.js";

const router = express.Router();
const ROLEPLAY_SERVICE_URL = process.env.ROLEPLAY_SERVICE_URL;

// --- Announcements endpoints ---
// List lobby announcements
router.get("/lobbies/:lobbyId/announcements", (req, res) => {
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements`, {
    headers: buildHeaders(req)
  });
});

// Get a single announcement
router.get("/lobbies/:lobbyId/announcements/:announcementId", (req, res) => {
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId}`, {
    headers: buildHeaders(req)
  });
});

// Create announcement
router.post("/lobbies/:lobbyId/announcements", (req, res) => {
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements`, {
    method: "POST",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body),
  });
});

// Update announcement
router.put("/lobbies/:lobbyId/announcements/:announcementId", (req, res) => {
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId}`, {
    method: "PUT",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body),
  });
});

// Delete an announcement
router.delete("/lobbies/:lobbyId/announcements/:announcementId", (req, res) => {
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements/${req.params.announcementId}`, {
    method: "DELETE",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
  });
});

// Delete all announcements for a lobby
router.delete("/lobbies/:lobbyId/announcements", (req, res) => {
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/lobbies/${req.params.lobbyId}/announcements`, {
    method: "DELETE",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
  });
});

// --- Roles ---
// Assign roles to a list of players
router.post("/roles", (req, res) =>
  proxyRequest(res, `${ROLEPLAY_SERVICE_URL}/roles`, {
    method: "POST",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body),
  })
);

export default router;