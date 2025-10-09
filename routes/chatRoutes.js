import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";

const router = express.Router();

const commBase = process.env.COMMUNICATION_SERVICE_URL;

if (commBase) {
  // Proxy REST /chat (all methods)
  router.use(
    "/chat",
    createProxyMiddleware({
      target: commBase,
      changeOrigin: true,
      pathRewrite: { "^/chat": "/chat" },
      onProxyReq: (proxyReq, req, res) => {
        if (req.body && Object.keys(req.body).length) {
          const bodyData = JSON.stringify(req.body);
          proxyReq.setHeader("Content-Type", "application/json");
          proxyReq.setHeader("Content-Length", Buffer.byteLength(bodyData));
          proxyReq.write(bodyData);
        }
      },
    })
  );

  // Proxy socket.io WebSocket endpoint (path usually /socket.io)
  router.use(
    "/socket.io",
    createProxyMiddleware({
      target: commBase,
      changeOrigin: true,
      ws: true,
      logLevel: "warn",
    })
  );
} else {
  console.warn(
    "[Gateway] COMMUNICATION_SERVICE_URL is not set; /chat and socket.io will not be proxied"
  );
}

export default router;
