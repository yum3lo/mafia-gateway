import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";

const router = express.Router();
const GAME_SERVICE_URL = process.env.GAME_SERVICE_URL;

// game control
router.post("/create", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.get("/:id", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}`)
);

router.post("/join", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.post("/:id/leave", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/leave`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.post("/:id/start", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.patch("/:id/end", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/end`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.delete("/:id", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}`, {
    method: "DELETE",
  })
);

// phase
router.patch("/:id/phase", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/phase`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.get("/:id/phase", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/phase`)
);

// broadcast event
router.post("/:id/broadcast", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/broadcast`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// player
router.get("/:gameId/players/:userId", (req, res) =>
  proxyRequest(
    res,
    `${GAME_SERVICE_URL}/games/${req.params.gameId}/players/${req.params.userId}`
  )
);

router.patch("/:gameId/players/:userId/status", (req, res) =>
  proxyRequest(
    res,
    `${GAME_SERVICE_URL}/games/${req.params.gameId}/players/${req.params.userId}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
    }
  )
);

export default router;