import express from "express";
import axios from "axios";
import "dotenv/config";

const router = express.Router();

router.all(/.*/, async (req, res) => {
  const start = Date.now();
  console.log(`[Gateway] ${req.method} ${req.originalUrl} - START`);

  const base = process.env.RUMORS_SERVICE_URL;
  if (!base) {
    console.error("[Gateway] RUMORS_SERVICE_URL is not configured");
    return res.status(503).json({
      status: "error",
      message: "Rumors service unavailable (no URL configured)",
    });
  }

  try {
    const subPath = req.url;
    let forwardedPath = "/rumors" + subPath;
    const url = base + forwardedPath;

    console.log(
      `[Gateway] Forwarding: ${req.method} ${req.originalUrl} -> ${url} (${
        Date.now() - start
      }ms)`
    );

    const headers = { ...req.headers };
    delete headers.host;
    delete headers["content-length"];

    const axiosStart = Date.now();
    const axiosConfig = {
      method: req.method,
      url,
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
      console.log(
        `[Gateway] Sending body:`,
        JSON.stringify(req.body).length,
        "bytes"
      );
      console.log(`[Gateway] Body:`, JSON.stringify(req.body));
    }

    console.log(`[Gateway] Making axios request...`);
    const response = await axios(axiosConfig);
    console.log(
      `[Gateway] Upstream responded: ${response.status} (${
        Date.now() - axiosStart
      }ms)`
    );

    res.status(response.status).send(response.data);
    console.log(`[Gateway] Total time: ${Date.now() - start}ms`);
  } catch (error) {
    console.error(
      `[Gateway] Error after ${Date.now() - start}ms:`,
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
