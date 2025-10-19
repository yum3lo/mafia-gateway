import express from "express";
import axios from "axios";
import "dotenv/config";
import logger from "../utils/logger.js";

const router = express.Router();

router.all(/.*/, async (req, res) => {
  const start = Date.now();
  logger.debug(`[Gateway Rumors] ${req.method} ${req.originalUrl} - START`);

  const base = process.env.RUMORS_SERVICE_URL;
  if (!base) {
    logger.error("[Gateway Rumors] RUMORS_SERVICE_URL is not configured");
    return res.status(503).json({
      status: "error",
      message: "Rumors service unavailable (no URL configured)",
    });
  }

  try {
    let forwardedPath = req.originalUrl;

    logger.debug(
      `[Gateway Rumors] Forwarding: ${req.method} ${
        req.originalUrl
      } -> ${base}${forwardedPath} (${Date.now() - start}ms)`
    );

    const headers = { ...req.headers };
    delete headers.host;
    delete headers["content-length"];

    const axiosConfig = {
      method: req.method,
      url: base + forwardedPath,
      headers,
      validateStatus: () => true,
      timeout: 10000,
    };

    if (
      req.method !== "GET" &&
      req.method !== "HEAD" &&
      req.method !== "DELETE"
    ) {
      axiosConfig.data = req.body;
      logger.debug(`[Gateway Rumors] Sending body:`, JSON.stringify(req.body));
    }

    const response = await axios(axiosConfig);
    logger.debug(`[Gateway Rumors] Upstream responded: ${response.status}`);

    res.status(response.status).send(response.data);
    logger.info(
      `[Gateway Rumors] ${req.method} ${req.originalUrl} - ${
        response.status
      } (${Date.now() - start}ms)`
    );
  } catch (error) {
    logger.error(
      `[Gateway Rumors] Error after ${Date.now() - start}ms:`,
      error.message || error
    );
    if (error.code === "ECONNABORTED") {
      return res
        .status(504)
        .json({ status: "error", message: "Request timeout" });
    }
    if (error.response)
      return res.status(error.response.status).send(error.response.data);
    res
      .status(502)
      .json({ status: "error", message: "Upstream service error" });
  }
});

export default router;
