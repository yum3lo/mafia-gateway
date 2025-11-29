import express from "express";
import cors from "cors";
import "dotenv/config";
import http from "http";
import { Server as IOServer } from "socket.io";
import { io as ClientIO } from "socket.io-client";

import logger from "./utils/logger.js";
import { authorize } from "./middleware/authorize.js";
import brokerClient from "./utils/brokerClient.js";

import rumorsRoutes from "./routes/rumorsRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import userManagementRoutes from "./routes/userManagementRoutes.js";
import gameRoutes from "./routes/gameRoutes.js";
import characterRoutes from "./routes/characterRoutes.js";
import townRoutes from "./routes/townRoutes.js";
import shopRoutes from "./routes/shopRoutes.js";
import votingRoutes from "./routes/votingRoutes.js";

const app = express();
app.use(cors());
app.use(express.json());

const port = process.env.GATEWAY_PORT || 3000;
const HOST = process.env.GATEWAY_HOST || "0.0.0.0";

app.use((req, res, next) => {
  logger.debug(`[Gateway] ${req.method} ${req.path}`);
  next();
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "gateway" });
});

app.use("/", userManagementRoutes); // register/login/validate

app.use("/game", authorize, gameRoutes);
app.use("/character", authorize, characterRoutes);
app.use("/town", authorize, townRoutes);
app.use("/rumors", authorize, rumorsRoutes);
app.use("/player-rumors", authorize, rumorsRoutes);
app.use("/chat", authorize, chatRoutes);
app.use("/shop", authorize, shopRoutes);
app.use("/voting", authorize, votingRoutes);

app.use((req, res, next) => {
  if (req.path === '/events') {
    logger.debug('[Gateway] Received Webhook Event]');
  } else {
    logger.debug(`[Gateway] ${req.method} ${req.path}`);
  }
  next();
});

app.post('/events', async (req, res) => {
  try {
    await brokerClient.handleWebhookEntry(req.body);
    res.status(200).json({ status: 'ok' });
  } catch (error) {
    logger.error('[Gateway] Webhook error: ', error);
    res.status(500).json({ error: 'Processing failed' });
  }
});

const server = http.createServer(app);
const io = new IOServer(server, {
  path: "/socket.io",
});

const COMM_BASE = process.env.COMMUNICATION_SERVICE_URL;

io.on("connection", (socket) => {
  logger.info(
    `[Gateway] Socket connected: ${socket.id}, query=${JSON.stringify(
      socket.handshake.query
    )}`
  );

  if (!COMM_BASE) {
    logger.error("[Gateway] COMMUNICATION_SERVICE_URL not set, disconnecting socket");
    socket.disconnect(true);
    return;
  }

  const qs = new URLSearchParams(socket.handshake.query).toString();
  const target = `${COMM_BASE.replace(/\/$/, "")}/socket.io/?${qs}`;

  logger.debug(`[Gateway] Connecting socket ${socket.id} to remote: ${target}`);

  const remote = ClientIO(COMM_BASE, {
    path: "/socket.io",
    query: socket.handshake.query,
    transports: ["websocket", "polling"],
  });

  socket.onAny((event, ...args) => {
    logger.debug(`[Gateway] Socket ${socket.id} emitting event: ${event}`);
    remote.emit(event, ...args);
  });

  remote.onAny((event, ...args) => {
    logger.debug(`[Gateway] Remote socket forwarding event to ${socket.id}: ${event}`);
    socket.emit(event, ...args);
  });

  const cleanup = () => {
    try {
      remote.disconnect();
      logger.debug(`[Gateway] Cleaned up remote connection for socket ${socket.id}`);
    } catch (e) {
      logger.error(`[Gateway] Error cleaning up remote connection: ${e.message}`);
    }
  };

  socket.on("disconnect", (reason) => {
    logger.info(`[Gateway] Local socket disconnected ${socket.id}: ${reason}`);
    cleanup();
  });

  remote.on("disconnect", (reason) => {
    logger.info(`[Gateway] Remote socket disconnected for ${socket.id}: ${reason}`);
    socket.disconnect(true);
  });
});

server.listen(port, HOST, async () => {
  logger.info(`[Gateway] Running on http://${HOST}:${port}`);
  logger.info(`[Gateway] User Management URL: ${process.env.USER_MANAGEMENT_URL}`);
  logger.info(`[Gateway] Game Service URL: ${process.env.GAME_SERVICE_URL}`);
  logger.info(`[Gateway] Rumors Service URL: ${process.env.RUMORS_SERVICE_URL}`);
  logger.info(`[Gateway] Communication Service URL: ${process.env.COMMUNICATION_SERVICE_URL}`);
  logger.info(`[Gateway] Character Service URL: ${process.env.CHARACTER_SERVICE_URL}`);
  logger.info(`[Gateway] Town Service URL: ${process.env.TOWN_SERVICE_URL}`);
  logger.info(`[Gateway] Roleplay Service URL: ${process.env.ROLEPLAY_SERVICE_URL}`);
  logger.info(`[Gateway] Shop Service URL: ${process.env.SHOP_SERVICE_URL}`);
  logger.info(`[Gateway] Task Service URL: ${process.env.TASK_SERVICE_URL}`);
  logger.info(`[Gateway] Voting Service URL: ${process.env.VOTING_SERVICE_URL}`);

  try {
    await brokerClient.initialize();
    logger.info(`[Gateway] Registered with Service Discovery as ${brokerClient.serviceName} (${brokerClient.serviceUrl})`);
  } catch (err) {
    logger.error(`[Gateway] Failed to register with Service Discovery: ${err.message}`);
  }
});

process.on('uncaughtException', (error) => {
  logger.error(`[Gateway] Uncaught Exception: ${error.message}`, error.stack);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error(`[Gateway] Unhandled Rejection at:`, promise, 'reason:', reason);
});

const shutdown = () => {
  logger.info('[Gateway] Shutting down gracefully...');
  server.close(() => {
    logger.info('[Gateway] Server closed');
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export default app;
