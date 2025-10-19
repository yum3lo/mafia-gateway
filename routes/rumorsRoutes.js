import express from "express";

import "dotenv/config";
import logger from "../utils/logger.js";
import { proxyWithLoadBalancer } from "../utils/proxyRequestWithLB.js";

const router = express.Router();

router.all(/.*/, async (req, res) => {
  const start = Date.now();
  logger.debug(`[Gateway Rumors] ${req.method} ${req.originalUrl} - START`);

  const SERVICE_NAME = "rumor_service";

  try {
    let forwardedPath = req.originalUrl;

    logger.debug(
      `[Gateway Rumors] Forwarding via Load Balancer: ${req.method} ${
        req.originalUrl
      } (${Date.now() - start}ms)`
    );

    const headers = { ...req.headers };
    delete headers.host;
    delete headers["content-length"];

    const fetchOptions = {
      method: req.method,
      headers,
    };

    if (
      req.method !== "GET" &&
      req.method !== "HEAD" &&
      req.method !== "DELETE"
    ) {
      fetchOptions.body = JSON.stringify(req.body);
      logger.debug(`[Gateway Rumors] Sending body:`, JSON.stringify(req.body));
    }

    return await proxyWithLoadBalancer(
      res,
      SERVICE_NAME,
      forwardedPath,
      fetchOptions
    );
  } catch (error) {
    logger.error(
      `[Gateway Rumors] Error after ${Date.now() - start}ms:`,
      error.message || error
    );
    return res
      .status(502)
      .json({ status: "error", message: "Upstream service error" });
  }
});

export default router;
