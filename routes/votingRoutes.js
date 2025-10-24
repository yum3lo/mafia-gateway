import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();

const VOTING_SERVICE_URL = process.env.VOTING_SERVICE_URL || "";
const VOTING_SERVICE_NAME = "voting-service";

async function routeAuth(req, res, next) {
  try {
    const incomingKey = req.headers["x-internal-service"];
    const configuredKey = process.env.INTERNAL_SERVICE_KEY;

    if (incomingKey) {
      if (configuredKey) {
        if (incomingKey === configuredKey) {
          req.isInternalService = true;
          return next();
        }
      } else {
        req.isInternalService = true;
        return next();
      }
    }
    return await authorize(req, res, next);
  } catch (err) {
    console.error("[Route Auth] Unexpected error:", err);
    return res.status(401).json({ status: "error", message: "Unauthorized" });
  }
}

router.use(routeAuth);

const buildForwardHeaders = (req, extra = {}) => {
  const headers = { ...(req.headers || {}), ...extra };
  delete headers.host;
  delete headers["content-length"];
  return headers;
};

const forwardInternalHeaderIfPresent = (headers, req) => {
  const incomingKey = req.headers["x-internal-service"];
  if (incomingKey) {
    headers["x-internal-service"] = incomingKey;
  } else if (req.isInternalService && process.env.INTERNAL_SERVICE_KEY) {
    headers["x-internal-service"] = process.env.INTERNAL_SERVICE_KEY;
  }
  return headers;
};

router.post("/games/:gameId/rounds", (req, res) =>
  proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/rounds`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(
      buildForwardHeaders(req, { "Content-Type": "application/json" }),
      req
    ),
    body: JSON.stringify(req.body),
  })
);

router.get("/games/:gameId/rounds", (req, res) =>
  proxyWithLoadBalancer(
    res,
    VOTING_SERVICE_NAME,
    `/games/${req.params.gameId}/rounds${req._parsedUrl?.search || ""}`,
    {
      headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
    }
  )
);

router.get("/games/:gameId/rounds/active", (req, res) =>
  proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/rounds/active`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.patch("/games/:gameId/rounds/:roundId/close", (req, res) =>
  proxyWithLoadBalancer(
    res,
    VOTING_SERVICE_NAME,
    `/games/${req.params.gameId}/rounds/${req.params.roundId}/close`,
    {
      method: "PATCH",
      headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, { "Content-Type": "application/json" }), req),
      body: JSON.stringify(req.body || {}),
    }
  )
);

router.get("/games/:gameId/rounds/:roundId/results", (req, res) =>
  proxyWithLoadBalancer(
    res,
    VOTING_SERVICE_NAME,
    `/games/${req.params.gameId}/rounds/${req.params.roundId}/results`,
    { headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req) }
  )
);

router.get("/games/:gameId/rounds/logs", (req, res) =>
  proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/rounds/logs`, {
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.post("/games/:gameId/votes", (req, res) =>
  proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/votes`, {
    method: "POST",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, { "Content-Type": "application/json" }), req),
    body: JSON.stringify(req.body),
  })
);

router.get("/games/:gameId/votes", (req, res) =>
  proxyWithLoadBalancer(
    res,
    VOTING_SERVICE_NAME,
    `/games/${req.params.gameId}/votes${req._parsedUrl?.search || ""}`,
    { headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req) }
  )
);

router.get("/games/:gameId/votes/:userId", (req, res) =>
  proxyWithLoadBalancer(
    res,
    VOTING_SERVICE_NAME,
    `/games/${req.params.gameId}/votes/${req.params.userId}${req._parsedUrl?.search || ""}`,
    { headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req) }
  )
);

router.delete("/games/:gameId/votes/:userId", (req, res) =>
  proxyWithLoadBalancer(res, VOTING_SERVICE_NAME, `/games/${req.params.gameId}/votes/${req.params.userId}${req._parsedUrl?.search || ""}`, {
    method: "DELETE",
    headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req), req),
  })
);

router.use(
  "/games/:gameId/rounds/:roundId/stream",
  createProxyMiddleware({
    target: VOTING_SERVICE_URL,
    changeOrigin: true,
    logLevel: "warn",
    selfHandleResponse: false,
    ws: true,
    onProxyReq: (proxyReq, req) => {
      const incomingKey = req.headers["x-internal-service"];
      if (incomingKey) {
        proxyReq.setHeader("x-internal-service", incomingKey);
      } else if (req.isInternalService && process.env.INTERNAL_SERVICE_KEY) {
        proxyReq.setHeader("x-internal-service", process.env.INTERNAL_SERVICE_KEY);
      }
      proxyReq.removeHeader("host");
    },
    pathRewrite: (path, req) => {
      return path.replace(/^\/voting/, "");
    },
  })
);

router.post("/games/:gameId/rounds/:roundId/publish", (req, res) =>
  proxyWithLoadBalancer(
    res,
    VOTING_SERVICE_NAME,
    `/games/${req.params.gameId}/rounds/${req.params.roundId}/publish`,
    {
      method: "POST",
      headers: forwardInternalHeaderIfPresent(buildForwardHeaders(req, { "Content-Type": "application/json" }), req),
      body: JSON.stringify(req.body || {}),
    }
  )
);

export default router;
