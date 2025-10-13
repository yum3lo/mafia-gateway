import jwt from "jsonwebtoken";
import redisClient from "../utils/redisClient.js";

const SECRET = process.env.JWT_SECRET || "supersecretkey";

export async function authorize(req, res, next) {
  const publicPaths = [
    "/auth/register",
    "/auth/login",
    "/auth/validate",
    "/health",
  ];
  if (publicPaths.includes(req.path)) return next();

  const authHeader = req.headers["authorization"];
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ status: "error", message: "Missing or invalid token" });
  }

  const token = authHeader.split(" ")[1];
  const cacheKey = `auth:${token}`;
  try {
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      console.log(`[Auth] Cache HIT for token`);
      req.user = JSON.parse(cached);
      return next();
    }

    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;

    await redisClient.setEx(cacheKey, 600, JSON.stringify(decoded)); // TTL 10 minutes

    // delete req.headers["authorization"];
    next();
  } catch (err) {
    console.error(`[Auth] Error: ${err.message}`);
    return res
      .status(401)
      .json({ status: "error", message: "Invalid or expired token" });
  }
}
