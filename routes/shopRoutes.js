import express from "express";
import { cache } from "../middleware/cache.js";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { buildHeaders } from "../utils/buildHeaders.js";
import logger from "../utils/logger.js";

const router = express.Router();
const SHOP_SERVICE_URL = process.env.SHOP_SERVICE_URL;
const SHOP_SERVICE_NAME = "shop-service";

// --- Customization Shop ---

// Purchase cosmetic item
router.post("/items/purchase", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /shop/items/purchase - userId: ${req.body.userId}, itemId: ${req.body.itemId}`);
    await proxyWithLoadBalancer(res, SHOP_SERVICE_NAME, `/items/purchase`, {
      method: "POST",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    logger.info(`[Gateway] User ${req.body.userId} purchased item ${req.body.itemId} successfully`);
  } catch (error) {
    logger.error(`[Gateway] Error purchasing item:`, error.message);
  }
});

// Get all items
router.get("/items", cache('shop'), async (req, res) => {
  try {
    logger.debug(`[Gateway] GET /shop/items - Fetching all shop items`);
    await proxyWithLoadBalancer(res, SHOP_SERVICE_NAME, `/items`, {
      method: "GET",
      headers: buildHeaders(req),
    });
  } catch (error) {
    logger.error(`[Gateway] Error fetching shop items:`, error.message);
  }
});

// Create new item
router.post("/items", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /shop/items - Creating new item: ${req.body.name}`);
    await proxyWithLoadBalancer(res, SHOP_SERVICE_NAME, `/items`, {
      method: "POST",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    logger.info(`[Gateway] Shop item ${req.body.name} created successfully`);
  } catch (error) {
    logger.error(`[Gateway] Error creating shop item:`, error.message);
  }
});

// Update existing item
router.put("/items/:itemId", async (req, res) => {
  try {
    logger.info(`[Gateway] PUT /shop/items/${req.params.itemId} - Updating item`);
    await proxyWithLoadBalancer(res, SHOP_SERVICE_NAME, `/items/${req.params.itemId}`, {
      method: "PUT",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    logger.info(`[Gateway] Shop item ${req.params.itemId} updated successfully`);
  } catch (error) {
    logger.error(`[Gateway] Error updating shop item:`, error.message);
  }
});

// Delete item
router.delete("/items/:itemId", async (req, res) => {
  try {
    logger.info(`[Gateway] DELETE /shop/items/${req.params.itemId} - Deleting item`);
    await proxyWithLoadBalancer(res, SHOP_SERVICE_NAME, `/items/${req.params.itemId}`, {
      method: "DELETE",
      headers: buildHeaders(req),
    });
    logger.info(`[Gateway] Shop item ${req.params.itemId} deleted successfully`);
  } catch (error) {
    logger.error(`[Gateway] Error deleting shop item:`, error.message);
  }
});

// --- Marketplace ---

// Get shop items based on day and player roles
router.post("/marketplace", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /shop/marketplace - Fetching marketplace items`);
    const response = await proxyWithLoadBalancer(res, SHOP_SERVICE_NAME, `/marketplace`, {
      method: "POST",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    logger.debug(`[Gateway] Marketplace items fetched successfully:`, response);
  } catch (error) {
    logger.error(`[Gateway] Error fetching marketplace items:`, error.message);
  }
});

// Purchase item from marketplace
router.post("/marketplace/purchase", async (req, res) => {
  try {
    logger.info(`[Gateway] POST /shop/marketplace/purchase - userId: ${req.body.userId}, itemId: ${req.body.itemId}`);
    await proxyWithLoadBalancer(res, SHOP_SERVICE_NAME, `/marketplace/purchase`, {
      method: "POST",
      headers: buildHeaders(req, { "Content-Type": "application/json" }),
      body: JSON.stringify(req.body),
    });
    logger.info(`[Gateway] User ${req.body.userId} purchased item ${req.body.itemId} from marketplace`);
  } catch (error) {
    logger.error(`[Gateway] Error purchasing from marketplace:`, error.message);
  }
});

export default router;
