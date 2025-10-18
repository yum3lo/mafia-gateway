import fetch from "node-fetch";
import logger from "../utils/logger.js";

const DEFAULT_CONCURRENT_LIMIT = 20;
const DEFAULT_REQUEST_TIMEOUT_MS = 1000;

let GLOBAL_CONCURRENT_LIMIT = DEFAULT_CONCURRENT_LIMIT;
let GLOBAL_REQUEST_TIMEOUT_MS = DEFAULT_REQUEST_TIMEOUT_MS;

const concurrentCounts = new Map();


export function setGatewayLimits({ concurrentLimit, timeoutMs } = {}) {
  if (typeof concurrentLimit === "number") GLOBAL_CONCURRENT_LIMIT = concurrentLimit;
  if (typeof timeoutMs === "number") GLOBAL_REQUEST_TIMEOUT_MS = timeoutMs;
}

export async function proxyRequest(res, targetUrl, options = {}, serviceName = "service") {
  logger.info(`[Gateway] proxyRequest -> ${serviceName}: ${targetUrl}`);

  let serviceKey = serviceName && String(serviceName).trim() ? String(serviceName).trim() : null;
  if (!serviceKey) {
    try {
      const u = new URL(targetUrl);
      serviceKey = u.host;
    } catch (e) {
      serviceKey = "unknown-service";
    }
  }

  const current = concurrentCounts.get(serviceKey) || 0;
  if (current >= GLOBAL_CONCURRENT_LIMIT) {
    logger.warn(`[Gateway] concurrency limit reached for ${serviceKey} (${current} >= ${GLOBAL_CONCURRENT_LIMIT})`);
    return res.status(429).json({
      status: "error",
      message: "Too many concurrent requests to service",
    });
  }

  concurrentCounts.set(serviceKey, current + 1);

  const controller = new AbortController();
  let timeoutId = null;
  timeoutId = setTimeout(() => {
    try {
      controller.abort();
    } catch (e) {}
  }, GLOBAL_REQUEST_TIMEOUT_MS);

  const fetchOptions = { ...options, signal: controller.signal };

  try {
    const response = await fetch(targetUrl, fetchOptions);

    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const data = await response.json();
      return res.status(response.status).json(data);
    } else {
      const text = await response.text();
      return res.status(response.status).send(text);
    }
  } catch (error) {
    if (error && (error.name === "AbortError" || error.type === "aborted")) {
      logger.error(`[Gateway] Request to ${serviceKey} timed out: ${targetUrl}`);
      return res.status(504).json({
        status: "error",
        message: "Service request timed out",
      });
    }

    logger.error(`[Gateway] Error proxying to ${serviceKey}:`, error && error.message ? error.message : error);
    return res.status(503).json({
      status: "error",
      message: `${serviceKey} unavailable`,
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    const cur = concurrentCounts.get(serviceKey) || 1;
    concurrentCounts.set(serviceKey, Math.max(0, cur - 1));
  }
}
