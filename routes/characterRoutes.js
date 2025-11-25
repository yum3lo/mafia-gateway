import express from "express";
import brokerClient from "../utils/brokerClient.js";
import { cache } from "../middleware/cache.js";
import { invalidateCache } from "../utils/cacheInvalidation.js";
import logger from "../utils/logger.js";

const router = express.Router();
const CHARACTER_SERVICE_NAME = "character_service";

// Get a character by user id
router.get("/characters/:userId", cache('character'), async (req, res) => {
  logger.info(`[Gateway] GET /character/characters/${req.params.userId}`);
  try {
    const result = await brokerClient.sendRequest(CHARACTER_SERVICE_NAME, "getCharacter", { 
      userId: req.params.userId 
    });
    res.json(result);
  } catch (err) {
    res.status(404).json({ status: "error", message: "Character not found" });
  }
});

// Update a character
router.put("/characters/:userId", async (req, res) => {
  logger.info(`[Gateway] PUT /character/characters/${req.params.userId}`);
  try {
    const result = await brokerClient.sendRequest(CHARACTER_SERVICE_NAME, "updateCharacter", {
      userId: req.params.userId,
      ...req.body
    });
    await invalidateCache(`/character/characters/${req.params.userId}`);
    res.json(result);
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

// --- Asset endpoints (inlined) ---
// list all assets
router.get("/assets", cache('default'), async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(CHARACTER_SERVICE_NAME, "listAssets", {});
    res.json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

// get assets for a specific user (must come before :assetId route)
router.get("/assets/user/:userId", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(CHARACTER_SERVICE_NAME, "getUserAssets", {
      userId: req.params.userId
    });
    res.json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

// get asset by id (keep this after /assets/user/:userId)
router.get("/assets/:assetId", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(CHARACTER_SERVICE_NAME, "getAsset", {
      assetId: req.params.assetId
    });
    res.json(result);
  } catch (err) {
    res.status(404).json(err);
  }
});

// --- Inventory endpoints (inlined) ---
// get inventory for user
router.get("/inventory/:userId", cache('default'), async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(CHARACTER_SERVICE_NAME, "getInventory", {
      userId: req.params.userId
    });
    res.json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

// add item to inventory
router.post("/inventory/:userId/items", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(CHARACTER_SERVICE_NAME, "addItem", {
      userId: req.params.userId,
      ...req.body
    });
    await invalidateCache(`/character/inventory/${req.params.userId}`);
    res.json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

// use item
router.put("/inventory/:userId/items/:itemId/use", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(CHARACTER_SERVICE_NAME, "useItem", {
      userId: req.params.userId,
      itemId: req.params.itemId,
      ...req.body
    });
    await invalidateCache(`/character/inventory/${req.params.userId}`);
    res.json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

// list items by type
router.get("/inventory/:userId/items/type/:itemType", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(CHARACTER_SERVICE_NAME, "getItemsByType", {
      userId: req.params.userId,
      itemType: req.params.itemType
    });
    res.json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

// remove item
router.delete("/inventory/:userId/items/:itemId", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(CHARACTER_SERVICE_NAME, "removeItem", {
      userId: req.params.userId,
      itemId: req.params.itemId
    });
    await invalidateCache(`/character/inventory/${req.params.userId}`);
    res.json(result);
  } catch (err) {
    res.status(500).json(err);
  }
});

export default router;