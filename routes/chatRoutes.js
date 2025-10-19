import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import logger from "../utils/logger.js";

const router = express.Router();

const commBase = process.env.COMMUNICATION_SERVICE_URL;

if (commBase) {
  router.use(
    "/",
    createProxyMiddleware({
      target: commBase,
      changeOrigin: true,
      onProxyReq: (proxyReq, req, res) => {
        logger.debug(
          `[Gateway Chat] Proxying ${req.method} ${req.url} to ${commBase}`
        );
        if (req.body && Object.keys(req.body).length) {
          const bodyData = JSON.stringify(req.body);
          proxyReq.setHeader("Content-Type", "application/json");
          proxyReq.setHeader("Content-Length", Buffer.byteLength(bodyData));
          proxyReq.write(bodyData);
        }
      },
      onProxyRes: (proxyRes, req, res) => {
        logger.debug(
          `[Gateway Chat] Response ${proxyRes.statusCode} for ${req.method} ${req.url}`
        );
      },
      onError: (err, req, res) => {
        logger.error(
          `[Gateway Chat] Proxy error for ${req.method} ${req.url}:`,
          err.message
        );
      },
    })
  );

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

  logger.info(`[Gateway Chat] Chat routes configured with target: ${commBase}`);
} else {
  logger.warn(
    "[Gateway Chat] COMMUNICATION_SERVICE_URL is not set; /chat and socket.io will not be proxied"
  );
}

export default router;
