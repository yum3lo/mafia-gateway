import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import 'dotenv/config';

const app = express();
app.use(cors());
app.use(express.json());

const port = process.env.GATEWAY_PORT || 3000;

// service URLs
const USER_MANAGEMENT_URL = process.env.USER_MANAGEMENT_URL;

app.use((req, res, next) => {
  console.log(`[Gateway] ${req.method} ${req.path}`);
  next();
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "gateway" });
});

// USER MANAGEMENT ROUTES

app.post("/auth/register", async (req, res) => {
  try {
    const response = await fetch(`${USER_MANAGEMENT_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });
    
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({ 
      status: "error", 
      message: "User service unavailable" 
    });
  }
});

app.post("/auth/login", async (req, res) => {
  try {
    const response = await fetch(`${USER_MANAGEMENT_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });
    
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({ 
      status: "error", 
      message: "User service unavailable" 
    });
  }
});

app.post("/auth/validate", async (req, res) => {
  try {
    const response = await fetch(`${USER_MANAGEMENT_URL}/auth/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });
    
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({ 
      status: "error", 
      message: "User service unavailable" 
    });
  }
});

app.get("/users/:id", async (req, res) => {
  try {
    const response = await fetch(`${USER_MANAGEMENT_URL}/users/${req.params.id}`);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({ 
      status: "error", 
      message: "User service unavailable" 
    });
  }
});

app.get("/users/:id/currency", async (req, res) => {
  try {
    const response = await fetch(`${USER_MANAGEMENT_URL}/users/${req.params.id}/currency`);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({ 
      status: "error", 
      message: "User service unavailable" 
    });
  }
});

app.patch("/users/:id/currency/global", async (req, res) => {
  try {
    const response = await fetch(`${USER_MANAGEMENT_URL}/users/${req.params.id}/currency/global`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });
    
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({ 
      status: "error", 
      message: "User service unavailable" 
    });
  }
});

app.patch("/users/:id/currency/ingame", async (req, res) => {
  try {
    const response = await fetch(`${USER_MANAGEMENT_URL}/users/${req.params.id}/currency/ingame`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });
    
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({ 
      status: "error", 
      message: "User service unavailable" 
    });
  }
});

app.delete("/users/:id", async (req, res) => {
  try {
    const response = await fetch(`${USER_MANAGEMENT_URL}/users/${req.params.id}`, {
      method: "DELETE"
    });
    
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({ 
      status: "error", 
      message: "User service unavailable" 
    });
  }
});

app.post("/users/bulk", async (req, res) => {
  try {
    const response = await fetch(`${USER_MANAGEMENT_URL}/users/bulk`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });
    
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({ 
      status: "error", 
      message: "User service unavailable" 
    });
  }
});

// SERVICE-TO-SERVICE ROUTES (INTERNAL)
// ============================================
// they will be used by other services to communicate through the gateway
// authentication/authorization here for service-to-service communication

app.post("/internal/users/bulk", async (req, res) => {
  // TODO: Add service authentication check here
  // For now, just forward the request
  try {
    const response = await fetch(`${USER_MANAGEMENT_URL}/users/bulk`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body)
    });
    
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error("[Gateway] Error forwarding to user service:", error);
    res.status(503).json({ 
      status: "error", 
      message: "User service unavailable" 
    });
  }
});

app.use((req, res) => {
  res.status(404).json({ 
    status: "error", 
    message: "Route not found" 
  });
});

app.listen(port, () => {
  console.log(`[Gateway] Running on http://localhost:${port}`);
  console.log(`[Gateway] User Management URL: ${USER_MANAGEMENT_URL}`);
});