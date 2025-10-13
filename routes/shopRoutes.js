import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";
import { cache } from "../middleware/cache.js";

const router = express.Router();
const SHOP_SERVICE_URL = process.env.SHOP_SERVICE_URL;

// --- Customization Shop ---
// Get all items
router.get("/items", cache, (req, res) =>
  proxyRequest(res, `${SHOP_SERVICE_URL}/items`)
);

// Create item
router.post("/items", (req, res) =>
  proxyRequest(res, `${SHOP_SERVICE_URL}/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// Update item
router.put("/items/:itemId", (req, res) =>
  proxyRequest(res, `${SHOP_SERVICE_URL}/items/${req.params.itemId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// Delete item
router.delete("/items/:itemId", (req, res) =>
  proxyRequest(res, `${SHOP_SERVICE_URL}/items/${req.params.itemId}`, {
    method: "DELETE",
  })
);

// --- Marketplace ---
// Get shop items based on day and player roles
router.post("/marketplace", (req, res) =>
  proxyRequest(res, `${SHOP_SERVICE_URL}/marketplace`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

export default router;
