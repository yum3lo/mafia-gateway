import express from "express";
import axios from "axios";
import { proxyRequest } from "../utils/proxyRequest.js";
import { cache } from "../middleware/cache.js";
import { buildHeaders } from "../utils/buildHeaders.js";
import { invalidateCache } from "../utils/cacheInvalidation.js";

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

router.get("/", async (req, res) => {
  try {
    const response = await axios.get(
      `${GAME_SERVICE_URL}/games`,
      { headers: buildHeaders(req) }
    );
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error(`[Gateway] Error listing games:`, error.response?.data || error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.get("/:id", cache('game'), (req, res) =>
  proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}`, {
    headers: buildHeaders(req)
  })
);

router.post("/join", async (req, res) => {
  try {
    const response = await axios.post(
      `${GAME_SERVICE_URL}/games/join`,
      req.body,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );
    
    if (response.data.gameId) {
      await invalidateCache(`/game/${response.data.gameId}*`);
      await invalidateCache(`/game/${response.data.gameId}`);
    }
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error(`[Gateway] Error joining game:`, error.response?.data || error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.post("/:gameId/join", async (req, res) => {
  try {
    const response = await axios.post(
      `${GAME_SERVICE_URL}/games/${req.params.gameId}/join`,
      req.body,
      { headers: buildHeaders(req, { "Content-Type": "application/json" }) }
    );
    
    if (response.data.gameId) {
      await invalidateCache(`/game/${response.data.gameId}*`);
      await invalidateCache(`/game/${response.data.gameId}`);
    }
    
    res.status(response.status).json(response.data);
  } catch (error) {
    console.error(`[Gateway] Error joining game by ID:`, error.response?.data || error.message);
    res.status(error.response?.status || 500).json(
      error.response?.data || { status: "error", message: "Server error" }
    );
  }
});

router.post("/:id/leave", async (req, res) => {
  try {
    await proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/leave`, {
      method: "POST",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    
    // invalidating game cache after player leaves
    await invalidateCache(`/game/${req.params.id}*`);
  } catch (error) {
  }
});

router.post("/:id/start", async (req, res) => {
  try {
    await proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/start`, {
      method: "POST",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    
    // invalidating game cache after game starts (major state change)
    await invalidateCache(`/game/${req.params.id}*`);
  } catch (error) {
  }
});

router.patch("/:id/end", async (req, res) => {
  try {
    await proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/end`, {
      method: "PATCH",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    
    await invalidateCache(`/game/${req.params.id}*`);
  } catch (error) {
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}`, {
      method: "DELETE",
      headers: buildHeaders(req)
    });
    
    await invalidateCache(`/game/${req.params.id}*`);
  } catch (error) {
  }
});

// phase
router.patch("/:id/phase", async (req, res) => {
  try {
    await proxyRequest(res, `${GAME_SERVICE_URL}/games/${req.params.id}/phase`, {
      method: "PATCH",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    
    await invalidateCache(`/game/${req.params.id}/phase`);
    await invalidateCache(`/game/${req.params.id}`); // also main game state
  } catch (error) {
  }
});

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

router.patch("/:gameId/players/:userId/status", async (req, res) => {
  try {
    await proxyRequest(
      res,
      `${GAME_SERVICE_URL}/games/${req.params.gameId}/players/${req.params.userId}/status`,
      {
        method: "PATCH",
        headers: buildHeaders(req, { "Content-Type": "application/json" }),
        body: JSON.stringify(req.body),
      }
    );
    
    await invalidateCache(`/game/${req.params.gameId}/players/${req.params.userId}`);
    await invalidateCache(`/game/${req.params.gameId}`);
  } catch (error) {
  }
});

export default router;