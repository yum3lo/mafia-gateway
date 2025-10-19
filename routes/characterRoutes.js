import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";
import { cache } from "../middleware/cache.js";

const router = express.Router();
const CHARACTER_SERVICE_URL = process.env.CHARACTER_SERVICE_URL;

// Get a character by user id
router.get("/characters/:userId", cache(), (req, res) =>
  proxyRequest(res, `${CHARACTER_SERVICE_URL}/characters/${req.params.userId}`)
);

// Update a character
router.put("/characters/:userId", (req, res) =>
  proxyRequest(
    res,
    `${CHARACTER_SERVICE_URL}/characters/${req.params.userId}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
    }
  )
);

// Create a character
router.post("/characters", (req, res) =>
  proxyRequest(res, `${CHARACTER_SERVICE_URL}/characters`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// --- Asset endpoints (inlined) ---
// list all assets
router.get("/assets", cache(), (req, res) =>
  proxyRequest(res, `${CHARACTER_SERVICE_URL}/assets`)
);

// get assets for a specific user (must come before :assetId route)
router.get("/assets/user/:userId", (req, res) =>
  proxyRequest(res, `${CHARACTER_SERVICE_URL}/assets/user/${req.params.userId}`)
);

// get asset by id (keep this after /assets/user/:userId)
router.get("/assets/:assetId", (req, res) =>
  proxyRequest(res, `${CHARACTER_SERVICE_URL}/assets/${req.params.assetId}`)
);

// --- Inventory endpoints (inlined) ---
// get inventory for user
router.get("/inventory/:userId", cache(), (req, res) =>
  proxyRequest(res, `${CHARACTER_SERVICE_URL}/inventory/${req.params.userId}`)
);

// add item to inventory
router.post("/inventory/:userId/items", (req, res) =>
  proxyRequest(
    res,
    `${CHARACTER_SERVICE_URL}/inventory/${req.params.userId}/items`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
    }
  )
);

// use item
router.put("/inventory/:userId/items/:itemId/use", (req, res) =>
  proxyRequest(
    res,
    `${CHARACTER_SERVICE_URL}/inventory/${req.params.userId}/items/${req.params.itemId}/use`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
    }
  )
);

// list items by type
router.get("/inventory/:userId/items/type/:itemType", (req, res) =>
  proxyRequest(
    res,
    `${CHARACTER_SERVICE_URL}/inventory/${req.params.userId}/items/type/${req.params.itemType}`
  )
);

// remove item
router.delete("/inventory/:userId/items/:itemId", (req, res) =>
  proxyRequest(
    res,
    `${CHARACTER_SERVICE_URL}/inventory/${req.params.userId}/items/${req.params.itemId}`,
    { method: "DELETE" }
  )
);

export default router;
