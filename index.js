import express from "express";
import cors from "cors";
import "dotenv/config";
import http from "http";
import { Server as IOServer } from "socket.io";
import { io as ClientIO } from "socket.io-client";

import { authorize } from "./middleware/authorize.js";
import { flexibleAuth } from "./middleware/flexibleAuth.js";
import rumorsRoutes from "./routes/rumorsRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import userManagementRoutes from "./routes/userManagementRoutes.js";
import gameRoutes from "./routes/gameRoutes.js";
import characterRoutes from "./routes/characterRoutes.js";
import townRoutes from "./routes/townRoutes.js";
import roleplayRoutes from "./routes/roleplayRoutes.js";
import shopRoutes from "./routes/shopRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import votingRoutes from "./routes/votingRoutes.js";

const app = express();
app.use(cors());
app.use(express.json());

const port = process.env.GATEWAY_PORT || 3000;

app.use((req, res, next) => {
  console.log(`[Gateway] ${req.method} ${req.path}`);
  next();
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "gateway" });
});

app.use("/", userManagementRoutes); // register/login/validate

app.use("/game", flexibleAuth, gameRoutes);
app.use("/character", authorize, characterRoutes);
app.use("/town", authorize, townRoutes);
app.use("/rumors", authorize, rumorsRoutes);
app.use("/player-rumors", authorize, rumorsRoutes);
app.use("/chat", authorize, chatRoutes);
app.use("/roleplay", flexibleAuth, roleplayRoutes);
app.use("/shop", authorize, shopRoutes);
app.use("/tasks", authorize, taskRoutes);
app.use("/voting", authorize, votingRoutes);

app.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: "Route not found",
  });
});

// ---- Socket.IO proxying ----
const server = http.createServer(app);
const io = new IOServer(server, {
  path: "/socket.io",
});

const COMM_BASE = process.env.COMMUNICATION_SERVICE_URL;

io.on("connection", (socket) => {
  console.log(
    `[Gateway] socket connected: ${socket.id}, query=${JSON.stringify(
      socket.handshake.query
    )}`
  );

  if (!COMM_BASE) {
    console.warn(
      "[Gateway] COMMUNICATION_SERVICE_URL not set, disconnecting socket"
    );
    socket.disconnect(true);
    return;
  }

  const qs = new URLSearchParams(socket.handshake.query).toString();
  const target = `${COMM_BASE.replace(/\/$/, "")}/socket.io/?${qs}`;

  const remote = ClientIO(COMM_BASE, {
    path: "/socket.io",
    query: socket.handshake.query,
    transports: ["websocket", "polling"],
  });

  socket.onAny((event, ...args) => {
    remote.emit(event, ...args);
  });

  remote.onAny((event, ...args) => {
    socket.emit(event, ...args);
  });

  const cleanup = () => {
    try {
      remote.disconnect();
    } catch (e) {}
  };

  socket.on("disconnect", (reason) => {
    console.log(`[Gateway] local socket disconnected ${socket.id}: ${reason}`);
    cleanup();
  });

  remote.on("disconnect", (reason) => {
    console.log(
      `[Gateway] remote socket disconnected for ${socket.id}: ${reason}`
    );
    socket.disconnect(true);
  });
});

server.listen(port, () => {
  console.log(`[Gateway] Running on http://localhost:${port}`);
  console.log(`[Gateway] COMMUNICATION_SERVICE_URL: ${COMM_BASE}`);
  console.log(
    `[Gateway] User Management URL: ${process.env.USER_MANAGEMENT_URL}`
  );
  console.log(`[Gateway] Game Service URL: ${process.env.GAME_SERVICE_URL}`);
  console.log(
    `[Gateway] Rumors Service URL: ${process.env.RUMORS_SERVICE_URL}`
  );
  console.log(
    `[Gateway] Character Service URL: ${process.env.CHARACTER_SERVICE_URL}`
  );
  console.log(`[Gateway] Town Service URL: ${process.env.TOWN_SERVICE_URL}`);
  console.log(
    `[Gateway] Roleplay Service URL: ${process.env.ROLEPLAY_SERVICE_URL}`
  );
  console.log(`[Gateway] Shop Service URL: ${process.env.SHOP_SERVICE_URL}`);
  console.log(`[Gateway] Task Service URL: ${process.env.TASK_SERVICE_URL}`);
  console.log(
    `[Gateway] Voting Service URL: ${process.env.VOTING_SERVICE_URL}`
  );
});
