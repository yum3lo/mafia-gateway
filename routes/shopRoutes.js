import express from "express";
import { cache } from "../middleware/cache.js";
import brokerClient from "../utils/brokerClient.js";
import logger from "../utils/logger.js";

const router = express.Router();
const SHOP_SERVICE_NAME = "shop-service";

// --- Customization Shop ---

// Purchase cosmetic item
router.post("/items/purchase", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /shop/items/purchase - userId: ${req.body.userId}`);
    const result = await brokerClient.sendRequest(SHOP_SERVICE_NAME, "purchaseCosmeticItem", req.body);
    res.status(result.status === "error" ? 400 : 200).json(result);
  } catch (error) {
    logger.error(`[Gateway] Error purchasing item:`, error.message);
    res.status(500).json({ status: "error", message: error.message });
  }
});

// Get all items
router.get("/items", cache('shop'), async (req, res) => {
  try {
    logger.debug(`[Gateway] GET /shop/items`);
    const result = await brokerClient.sendRequest(SHOP_SERVICE_NAME, "getAllItems", {});
    res.json(result);
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

// --- Marketplace ---

// Purchase item from marketplace
router.post("/marketplace/purchase", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /shop/marketplace/purchase`);
    const result = await brokerClient.sendRequest(SHOP_SERVICE_NAME, "purchaseMarketplaceItem", req.body);
    res.status(result.status === "error" ? 400 : 200).json(result);
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

export default router;