import { authorize } from "./authorize.js";

// allows internal service requests with X-Internal-Service header
export function flexibleAuth(req, res, next) {
  const internalKey = req.headers["x-internal-service"];
  if (internalKey === process.env.INTERNAL_SERVICE_KEY) {
    req.isInternalService = true;
    return next();
  }
  
  return authorize(req, res, next);
}