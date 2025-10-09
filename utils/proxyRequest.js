import fetch from "node-fetch";

/**
 * Generic proxy helper to forward HTTP requests to internal services.
 * Handles network errors and formats consistent responses.
 */
export async function proxyRequest(res, targetUrl, options = {}, serviceName = "service") {
  try {
    const response = await fetch(targetUrl, options);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    console.error(`[Gateway] Error forwarding to ${serviceName}:`, error);
    res.status(503).json({
      status: "error",
      message: `${serviceName} unavailable`,
    });
  }
}