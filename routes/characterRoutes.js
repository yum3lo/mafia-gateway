import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";
import { cache } from "../middleware/cache.js";
import logger from "../utils/logger.js";

const router = express.Router();
const CHARACTER_SERVICE_URL = process.env.CHARACTER_SERVICE_URL;

// Get a character by user id
router.get("/characters/:userId", cache(), (req, res) => {
    logger.info(`[Gateway] GET /character/characters/${req.params.userId}`);
    return proxyRequest(res, `${CHARACTER_SERVICE_URL}/characters/${req.params.userId}`);
});

// Update a character
router.put("/characters/:userId", (req, res) => {
    logger.info(`[Gateway] PUT /character/characters/${req.params.userId}`);
    return proxyRequest(
        res,
        `${CHARACTER_SERVICE_URL}/characters/${req.params.userId}`,
        {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(req.body),
        }
    );
});

// Create a character
router.post("/characters", (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
        logger.warn(`[Gateway] POST /character/characters - Missing user ID`);
        return res.status(401).json({ error: "Unauthorized" });
    }
    logger.info(`[Gateway] POST /character/characters/${userId}`);
    return proxyRequest(res, `${CHARACTER_SERVICE_URL}/characters/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
    });
});

// --- Asset endpoints (inlined) ---
// list all assets
router.get("/assets", cache(), (req, res) => {
    logger.info(`[Gateway] GET /character/assets`);
    return proxyRequest(res, `${CHARACTER_SERVICE_URL}/assets`);
});

// get assets for a specific user (must come before :assetId route)
router.get("/assets/user/:userId", (req, res) => {
    logger.info(`[Gateway] GET /character/assets/user/${req.params.userId}`);
    return proxyRequest(res, `${CHARACTER_SERVICE_URL}/assets/user/${req.params.userId}`);
});

// get asset by id (keep this after /assets/user/:userId)
router.get("/assets/:assetId", (req, res) => {
    logger.info(`[Gateway] GET /character/assets/${req.params.assetId}`);
    return proxyRequest(res, `${CHARACTER_SERVICE_URL}/assets/${req.params.assetId}`);
});

// --- Inventory endpoints (inlined) ---
// get inventory for user
router.get("/inventory/:userId", cache(), (req, res) => {
    logger.info(`[Gateway] GET /character/inventory/${req.params.userId}`);
    return proxyRequest(res, `${CHARACTER_SERVICE_URL}/inventory/${req.params.userId}`);
});

// add item to inventory
router.post("/inventory/:userId/items", (req, res) => {
    logger.info(`[Gateway] POST /character/inventory/${req.params.userId}/items - Adding item: ${req.body.name || 'unknown'}`);
    return proxyRequest(
        res,
        `${CHARACTER_SERVICE_URL}/inventory/${req.params.userId}/items`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(req.body),
        }
    );
});

// use item
router.put("/inventory/:userId/items/:itemId/use", (req, res) => {
    logger.info(`[Gateway] PUT /character/inventory/${req.params.userId}/items/${req.params.itemId}/use`);
    return proxyRequest(
        res,
        `${CHARACTER_SERVICE_URL}/inventory/${req.params.userId}/items/${req.params.itemId}/use`,
        {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(req.body),
        }
    );
});

// list items by type
router.get("/inventory/:userId/items/type/:itemType", (req, res) => {
    logger.info(`[Gateway] GET /character/inventory/${req.params.userId}/items/type/${req.params.itemType}`);
    return proxyRequest(
        res,
        `${CHARACTER_SERVICE_URL}/inventory/${req.params.userId}/items/type/${req.params.itemType}`
    );
});

// remove item
router.delete("/inventory/:userId/items/:itemId", (req, res) => {
    logger.info(`[Gateway] DELETE /character/inventory/${req.params.userId}/items/${req.params.itemId}`);
    return proxyRequest(
        res,
        `${CHARACTER_SERVICE_URL}/inventory/${req.params.userId}/items/${req.params.itemId}`,
        { method: "DELETE" }
    );
});

export default router;
