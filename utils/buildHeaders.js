export function buildHeaders(req, additionalHeaders = {}) {
  const headers = { ...additionalHeaders };
  if (req.headers["x-internal-service"]) {
    headers["X-Internal-Service"] = req.headers["x-internal-service"];
  }
  return headers;
}