import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";

const router = express.Router();

const commBase = process.env.COMMUNICATION_SERVICE_URL;

if (commBase) {
  // Proxy REST /chat (all methods)
  router.use(
    "/",
    createProxyMiddleware({
      target: commBase,
      changeOrigin: true,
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
