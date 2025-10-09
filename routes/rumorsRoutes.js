import express from "express";
import axios from "axios";

const router = express.Router();

router.use(/^\/(?:rumors|player-rumors)(?:\/.*)?/, async (req, res) => {
  const base = process.env.RUMORS_SERVICE_URL;
  if (!base) {
    console.error("[Gateway] RUMORS_SERVICE_URL is not configured");
    return res.status(503).json({
      status: "error",
      message: "Rumors service unavailable (no URL configured)",
    });
  }

  try {
    let forwardedPath = req.originalUrl;
    if (forwardedPath.startsWith("/player-rumors")) {
      forwardedPath = forwardedPath.replace(/^\/player-rumors/, "/rumors");
    }

    const url = base + forwardedPath;

    const headers = { ...req.headers };
    delete headers.host;

    const axiosConfig = {
      method: req.method,
      url,
      headers,
      validateStatus: () => true,
    };

    if (
      req.method !== "GET" &&
      req.method !== "HEAD" &&
      req.method !== "DELETE"
    ) {
      axiosConfig.data = req.body;
    }

    const response = await axios(axiosConfig);
    // Proxy status and body
    res.status(response.status).send(response.data);
  } catch (error) {
    console.error(
      "[Gateway] Error forwarding to rumors service:",
      error.message || error
    );
    if (error.response)
      return res.status(error.response.status).send(error.response.data);
    res
      .status(502)
      .json({ status: "error", message: "Upstream service error" });
  }
});

export default router;
