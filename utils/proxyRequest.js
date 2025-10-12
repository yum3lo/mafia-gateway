import fetch from "node-fetch";

/**
 * Generic proxy helper to forward HTTP requests to internal services.
 * Handles JSON and non-JSON responses safely, logs errors and URLs.
 */
export async function proxyRequest(res, targetUrl, options = {}, serviceName = "service") {
  console.log(`[Gateway] proxyRequest -> ${serviceName}: ${targetUrl}`);

  try {
    const response = await fetch(targetUrl, options);

    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const data = await response.json();
      res.status(response.status).json(data);
    } else {
      const text = await response.text();
      res.status(response.status).send(text);
    }
  } catch (error) {
    console.error(`[Gateway] Error forwarding to ${serviceName}:`, error);
    res.status(503).json({
      status: "error",
      message: `${serviceName} unavailable`,
    });
  }
}
