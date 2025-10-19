import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import "dotenv/config";
import logger from "../utils/logger.js";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";

const router = express.Router();

const SERVICE_NAME = "communication_service";

// WebSocket proxy - uses static URL for sticky sessions
const commBase = process.env.COMMUNICATION_SERVICE_URL;

if (commBase) {
  router.use(
    "/socket.io",
    createProxyMiddleware({
      target: commBase,
      changeOrigin: true,
      ws: true,
      logLevel: "silent",
      onProxyReqWs: (proxyReq, req, socket) => {
        logger.debug(`[Gateway Chat] WebSocket connection to ${commBase}`);
      },
      onError: (err, req, res) => {
        logger.error(`[Gateway Chat] WebSocket error:`, err.message);
      },
    })
  );

  logger.info(
    `[Gateway Chat] WebSocket routes configured with target: ${commBase}`
  );
} else {
  logger.warn(
    "[Gateway Chat] COMMUNICATION_SERVICE_URL is not set; socket.io will not be proxied"
  );
}

router.all(/.*/, async (req, res) => {
  const start = Date.now();
  logger.debug(`[Gateway Chat] ${req.method} ${req.originalUrl} - START`);

  try {
    let forwardedPath = req.originalUrl;

    logger.debug(
      `[Gateway Chat] Forwarding via Load Balancer: ${req.method} ${
        req.originalUrl
      } (${Date.now() - start}ms)`
    );

    const headers = { ...req.headers };
    delete headers.host;
    delete headers["content-length"];

    const fetchOptions = {
      method: req.method,
      headers,
    };

    if (
      req.method !== "GET" &&
      req.method !== "HEAD" &&
      req.method !== "DELETE"
    ) {
      fetchOptions.body = JSON.stringify(req.body);
      logger.debug(`[Gateway Chat] Sending body:`, JSON.stringify(req.body));
    }

    return await proxyWithLoadBalancer(
      res,
      SERVICE_NAME,
      forwardedPath,
      fetchOptions
    );
  } catch (error) {
    logger.error(
      `[Gateway Chat] Error after ${Date.now() - start}ms:`,
      error.message || error
    );
    return res
      .status(502)
      .json({ status: "error", message: "Upstream service error" });
  }
});

export default router;
