import express from "express";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";
import { cache } from "../middleware/cache.js";
import logger from "../utils/logger.js";

const router = express.Router();

// list locations
router.get("/locations", cache(), async (req, res) => {
    logger.info(`[Gateway] GET /town/locations`);
    return proxyWithLoadBalancer(res, "town_service", "/locations");
});

// get location by id (now includes players from database)
router.get("/locations/:locationId", async (req, res) => {
    logger.info(`[Gateway] GET /town/locations/${req.params.locationId}`);
    return proxyWithLoadBalancer(res, "town_service", `/locations/${req.params.locationId}`);
});

// add location
router.post("/locations", async (req, res) => {
    logger.info(`[Gateway] POST /town/locations - Creating location: ${req.body.name || 'unknown'}`);
    return proxyWithLoadBalancer(res, "town_service", "/locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
    });
});

// update location (POST in the python service)
router.post("/locations/:locationId", async (req, res) => {
    logger.info(`[Gateway] POST /town/locations/${req.params.locationId} - Updating location`);
    return proxyWithLoadBalancer(res, "town_service", `/locations/${req.params.locationId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
    });
});

// delete location
router.delete("/locations/:locationId", async (req, res) => {
    logger.info(`[Gateway] DELETE /town/locations/${req.params.locationId}`);
    return proxyWithLoadBalancer(res, "town_service", `/locations/${req.params.locationId}`, {
        method: "DELETE"
    });
});

// --- Movement endpoints (inlined) ---
// record movement
router.post("/movements", async (req, res) => {
    logger.info(`[Gateway] POST /town/movements - User ${req.body.user_id || 'unknown'} moving to ${req.body.to_location || 'unknown'}`);
    return proxyWithLoadBalancer(res, "town_service", "/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
    });
});

// user movements
router.get("/movements/:userId", async (req, res) => {
    logger.info(`[Gateway] GET /town/movements/${req.params.userId}`);
    const queryString = req._parsedUrl.search || "";
    return proxyWithLoadBalancer(res, "town_service", `/movements/${req.params.userId}${queryString}`);
});

// location movements
router.get("/locations/:locationId/movements", cache(), async (req, res) => {
    logger.info(`[Gateway] GET /town/locations/${req.params.locationId}/movements`);
    const queryString = req._parsedUrl.search || "";
    return proxyWithLoadBalancer(res, "town_service", `/locations/${req.params.locationId}/movements${queryString}`);
});

export default router;
