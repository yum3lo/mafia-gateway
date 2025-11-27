import express from "express";
import brokerClient from "../utils/brokerClient.js";
import logger from "../utils/logger.js";

const router = express.Router();

const RUMOR_SERVICE_NAME = "rumor_service";

router.all(/.*/, async (req, res) => {
  const start = Date.now();
  logger.debug(`[Gateway Rumors] ${req.method} ${req.originalUrl} - START`);

  try {
    const result = await brokerClient.sendRequest(
      RUMOR_SERVICE_NAME,
      req.method,
      {
        path: req.originalUrl,
        body: req.body,
        headers: req.headers,
      }
    );
    res.status(result.status || 200).json(result.data || result);
  } catch (error) {
    logger.error(
      `[Gateway Rumors] Error after ${Date.now() - start}ms:`,
      error.message || error
    );
    res.status(502).json({ status: "error", message: "Upstream service error" });
  }
});

export default router;
