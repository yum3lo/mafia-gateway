import jwt from "jsonwebtoken";
import redisClient from "../utils/redisClient.js";
import logger from "../utils/logger.js";

const SECRET = process.env.JWT_SECRET || "supersecretkey";

export async function authorize(req, res, next) {
  const publicPaths = [
    "/auth/register",
    "/auth/login",
    "/auth/validate",
    "/health",
  ];

  if (publicPaths.includes(req.path)) {
    logger.debug(`[Gateway Auth] Public path accessed: ${req.path}`);
    return next();
  }

  const authHeader = req.headers["authorization"];
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    logger.warn(`[Gateway Auth] Missing or invalid authorization header for ${req.path}`);
    return res
      .status(401)
      .json({ status: "error", message: "Missing or invalid token" });
  }

  const token = authHeader.split(" ")[1];
  const cacheKey = `auth:${token}`;
  try {
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      logger.debug(`[Gateway Auth] Cache HIT for token - userId: ${JSON.parse(cached).id}`);
      req.user = JSON.parse(cached);
      return next();
    }

    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;

    await redisClient.setEx(cacheKey, 600, JSON.stringify(decoded)); // TTL 10 minutes

    // delete req.headers["authorization"];
    next();
  } catch (err) {
    logger.error(`[Gateway Auth] Error: ${err.message}`);
    return res
      .status(401)
      .json({ status: "error", message: "Invalid or expired token" });
  }
}
