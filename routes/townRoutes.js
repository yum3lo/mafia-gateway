import express from "express";
import brokerClient from "../utils/brokerClient.js";
import { cache } from "../middleware/cache.js";
import logger from "../utils/logger.js";

const router = express.Router();
const TOWN_SERVICE_NAME = "town_service";

// list locations
router.get("/locations", cache(), async (req, res) => {
  try {
    logger.info(`[Gateway] GET /town/locations`);
    const result = await brokerClient.sendRequest(TOWN_SERVICE_NAME, "getLocations", {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

// get location by id (now includes players from database)
router.get("/locations/:locationId", async (req, res) => {
  try {
    const result = await brokerClient.sendRequest(TOWN_SERVICE_NAME, "getLocationById", { 
      locationId: req.params.locationId 
    });
    res.json(result);
  } catch (err) {
    res.status(404).json({ status: "error", message: "Location not found" });
  }
});

export default router;