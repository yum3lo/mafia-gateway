import express from "express";
import { proxyRequest } from "../utils/proxyRequest.js";
import { cache } from "../middleware/cache.js";

const router = express.Router();
const TOWN_SERVICE_URL = process.env.TOWN_SERVICE_URL;

// list locations
router.get("/locations", cache(), (req, res) =>
  proxyRequest(res, `${TOWN_SERVICE_URL}/locations`)
);

// get location by id (now includes players from database)
router.get("/locations/:locationId", (req, res) =>
  proxyRequest(res, `${TOWN_SERVICE_URL}/locations/${req.params.locationId}`)
);

// add location
router.post("/locations", (req, res) =>
  proxyRequest(res, `${TOWN_SERVICE_URL}/locations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// update location (POST in the python service)
router.post("/locations/:locationId", (req, res) =>
  proxyRequest(res, `${TOWN_SERVICE_URL}/locations/${req.params.locationId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// delete location
router.delete("/locations/:locationId", (req, res) =>
  proxyRequest(res, `${TOWN_SERVICE_URL}/locations/${req.params.locationId}`, {
    method: "DELETE",
  })
);

// --- Movement endpoints (inlined) ---
// record movement
router.post("/movements", (req, res) =>
  proxyRequest(res, `${TOWN_SERVICE_URL}/movements`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  })
);

// user movements
router.get("/movements/:userId", (req, res) =>
  proxyRequest(
    res,
    `${TOWN_SERVICE_URL}/movements/${req.params.userId}${
      req._parsedUrl.search || ""
    }`
  )
);

// location movements
router.get("/locations/:locationId/movements", cache(), (req, res) =>
  proxyRequest(
    res,
    `${TOWN_SERVICE_URL}/locations/${req.params.locationId}/movements${
      req._parsedUrl.search || ""
    }`
  )
);

export default router;
