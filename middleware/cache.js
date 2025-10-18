import redisClient from "../utils/redisClient.js";
import logger from "../utils/logger.js";

const TTL_CONFIG = {
  user: 300,           // 5 minutes - user data changes rarely
  currency: 60,        // 1 minute - currency updates frequently
  game: 30,            // 30 seconds - game state changes often
  character: 600,      // 10 minutes - character data is very static
  shop: 300,           // 5 minutes - shop items don't change often
  announcements: 180,  // 3 minutes
  default: 120         // 2 minutes
};

export function cache(ttlKey = 'default') {
  return async function(req, res, next) {
    const key = req.originalUrl;
    const ttl = TTL_CONFIG[ttlKey] || TTL_CONFIG.default;

    try {
      const cachedData = await redisClient.get(key);
      if (cachedData) {
        logger.info(`[Cache] HIT for ${key}`);
        return res.json(JSON.parse(cachedData));
      }

      logger.info(`[Cache] MISS for ${key}`);
      const originalJson = res.json.bind(res);
      res.json = (data) => {
        redisClient.setEx(key, ttl, JSON.stringify(data));
        return originalJson(data);
      };
    } catch (err) {
      logger.error("Cache middleware error:", err);
    }

    next();
  };
}