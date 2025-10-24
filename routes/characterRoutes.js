import express from "express";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { cache } from "../middleware/cache.js";
import logger from "../utils/logger.js";

const router = express.Router();

// Get a character by user id
router.get("/characters/:userId", cache(), async (req, res) => {
    logger.info(`[Gateway] GET /character/characters/${req.params.userId}`);
    return proxyWithLoadBalancer(res, "character_service", `/characters/${req.params.userId}`);
});

// Update a character
router.put("/characters/:userId", async (req, res) => {
    logger.info(`[Gateway] PUT /character/characters/${req.params.userId}`);
    return proxyWithLoadBalancer(res, "character_service", `/characters/${req.params.userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
    });
});

// Create a character
router.post("/characters", async (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
        logger.warn(`[Gateway] POST /character/characters - Missing user ID`);
        return res.status(401).json({ error: "Unauthorized" });
    }
    const formattedUserId = userId.toString().match(/^user_\d+$/) ? userId : `user_${userId}`;

    logger.info(`[Gateway] POST /character/characters/${formattedUserId}`);
    return proxyWithLoadBalancer(res, "character_service", `/characters/${formattedUserId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
    });
});

// --- Asset endpoints (inlined) ---
// list all assets
router.get("/assets", cache(), async (req, res) => {
    logger.info(`[Gateway] GET /character/assets`);
    return proxyWithLoadBalancer(res, "character_service", "/assets");
});

// get assets for a specific user (must come before :assetId route)
router.get("/assets/user/:userId", async (req, res) => {
    logger.info(`[Gateway] GET /character/assets/user/${req.params.userId}`);
    return proxyWithLoadBalancer(res, "character_service", `/assets/user/${req.params.userId}`);
});

// get asset by id (keep this after /assets/user/:userId)
router.get("/assets/:assetId", async (req, res) => {
    logger.info(`[Gateway] GET /character/assets/${req.params.assetId}`);
    return proxyWithLoadBalancer(res, "character_service", `/assets/${req.params.assetId}`);
});

// --- Inventory endpoints (inlined) ---
// get inventory for user
router.get("/inventory/:userId", cache(), async (req, res) => {
    logger.info(`[Gateway] GET /character/inventory/${req.params.userId}`);
    return proxyWithLoadBalancer(res, "character_service", `/inventory/${req.params.userId}`);
});

// add item to inventory
router.post("/inventory/:userId/items", async (req, res) => {
    logger.info(`[Gateway] POST /character/inventory/${req.params.userId}/items - Adding item: ${req.body.name || 'unknown'}`);
    return proxyWithLoadBalancer(res, "character_service", `/inventory/${req.params.userId}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
    });
});

// use item
router.put("/inventory/:userId/items/:itemId/use", async (req, res) => {
    logger.info(`[Gateway] PUT /character/inventory/${req.params.userId}/items/${req.params.itemId}/use`);
    return proxyWithLoadBalancer(res, "character_service", `/inventory/${req.params.userId}/items/${req.params.itemId}/use`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
    });
});

// list items by type
router.get("/inventory/:userId/items/type/:itemType", async (req, res) => {
    logger.info(`[Gateway] GET /character/inventory/${req.params.userId}/items/type/${req.params.itemType}`);
    return proxyWithLoadBalancer(res, "character_service", `/inventory/${req.params.userId}/items/type/${req.params.itemType}`);
});

// remove item
router.delete("/inventory/:userId/items/:itemId", async (req, res) => {
    logger.info(`[Gateway] DELETE /character/inventory/${req.params.userId}/items/${req.params.itemId}`);
    return proxyWithLoadBalancer(res, "character_service", `/inventory/${req.params.userId}/items/${req.params.itemId}`, {
        method: "DELETE"
    });
});

export default router;
