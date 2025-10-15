import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";
import { cache } from "../middleware/cache.js";
import { buildHeaders } from "../utils/buildHeaders.js";

const router = express.Router();
const GAME_SERVICE_URL = process.env.GAME_SERVICE_URL;

// game control
router.post("/create", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/create`, {
    method: "POST",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body),
  })
);

router.get("/:id", cache('game'), (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}`, {
    headers: buildHeaders(req)
  })
);

router.post("/join", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/join`, {
    method: "POST",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body),
  })
);

router.post("/:id/leave", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/leave`, {
    method: "POST",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body),
  })
);

router.post("/:id/start", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/start`, {
    method: "POST",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body),
  })
);

router.patch("/:id/end", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/end`, {
    method: "PATCH",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body),
  })
);

router.delete("/:id", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}`, {
    method: "DELETE",
    headers: buildHeaders(req)
  })
);

// phase
router.patch("/:id/phase", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/phase`, {
    method: "PATCH",
    headers: buildHeaders(req, { "Content-Type": "application/json" }),
    body: JSON.stringify(req.body),
  })
);

router.get("/:id/phase", (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/phase`, {
    headers: buildHeaders(req)
  })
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
router.get("/:gameId/players/:userId", cache('game'), (req, res) =>
  proxyRequest(
    res,
    `${GAME_SERVICE_URL}/games/${req.params.gameId}/players/${req.params.userId}`,
    {
      headers: buildHeaders(req)
    }
  )
);

router.patch("/:gameId/players/:userId/status", (req, res) =>
  proxyRequest(
    res,
    `${GAME_SERVICE_URL}/games/${req.params.gameId}/players/${req.params.userId}/status`,
    {
      method: "PATCH",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    }
  )
);

export default router;