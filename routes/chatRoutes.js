import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import "dotenv/config";
import logger from "../utils/logger.js";
import brokerClient from "../utils/brokerClient.js";

const router = express.Router();

const COMMUNICATION_SERVICE_NAME = "communication_service";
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
    const result = await brokerClient.sendRequest(
      COMMUNICATION_SERVICE_NAME,
      req.method,
      {
        path: req.originalUrl,
        body: req.body,
        headers: req.headers,
      }
    );
    res.status(result.status || 200).json(result.data || result);
  } catch (error) {
    logger.error(
      `[Gateway Chat] Error after ${Date.now() - start}ms:`,
      error.message || error
    );
    res.status(502).json({ status: "error", message: "Upstream service error" });
  }
});

export default router;
