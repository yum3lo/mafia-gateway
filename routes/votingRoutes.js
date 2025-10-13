import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";
import { createProxyMiddleware } from "http-proxy-middleware";

const router = express.Router();
const VOTING_SERVICE_URL = process.env.VOTING_SERVICE_URL;

router.post("/games/:gameId/rounds", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/rounds`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.get("/games/:gameId/rounds", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/rounds${req._parsedUrl?.search || ""}`)
);

router.get("/games/:gameId/rounds/active", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/rounds/active`)
);

router.patch("/games/:gameId/rounds/:roundId/close", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/rounds/${req.params.roundId}/close`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body || {}),
  })
);

router.get("/games/:gameId/rounds/:roundId/results", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/rounds/${req.params.roundId}/results`)
);

router.get("/games/:gameId/rounds/logs", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/rounds/logs`)
);

router.post("/games/:gameId/votes", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/votes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

router.get("/games/:gameId/votes", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/votes${req._parsedUrl?.search || ""}`)
);

router.get("/games/:gameId/votes/:userId", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/votes/${req.params.userId}${req._parsedUrl?.search || ""}`)
);

router.delete("/games/:gameId/votes/:userId", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/votes/${req.params.userId}${req._parsedUrl?.search || ""}`, {
    method: "DELETE"
  })
);

router.use(
  "/games/:gameId/rounds/:roundId/stream",
  createProxyMiddleware({
    target: VOTING_SERVICE_URL,
    changeOrigin: true,
    logLevel: "warn",
    selfHandleResponse: false,
  })
);

router.post("/games/:gameId/rounds/:roundId/publish", (req, res) =>
  proxyRequest(res, `${VOTING_SERVICE_URL}/games/${req.params.gameId}/rounds/${req.params.roundId}/publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body || {}),
  })
);

export default router;
