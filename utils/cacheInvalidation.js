import redisClient from "./redisClient.js";
import logger from "../utils/logger.js";

export async function invalidateCache(pattern) {
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
      logger.debug(`[Cache] Invalidated ${keys.length} keys matching ${pattern}`);
    }
  } catch (err) {
    logger.error("Cache invalidation error:", err);
  }
}

// for example: invalidateCache('/users/123*') would clear all cached data for user 123