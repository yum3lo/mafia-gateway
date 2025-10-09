import express from "express";
import cors from "cors";
import "dotenv/config.js";
import userManagementRoutes from './routes/userManagementRoutes.js'
import gameRoutes from './routes/gameRoutes.js'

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

// mount routes
app.use("/", userManagementRoutes);
app.use("/", gameRoutes);

app.use((req, res) => {
  res.status(404).json({ 
    status: "error", 
    message: "Route not found" 
  });
});

app.listen(port, () => {
  console.log(`[Gateway] Running on http://localhost:${port}`);
  console.log(`[Gateway] User Management URL: ${process.env.USER_MANAGEMENT_URL}`);
  console.log(`[Gateway] Game Service URL: ${process.env.GAME_SERVICE_URL}`);
});