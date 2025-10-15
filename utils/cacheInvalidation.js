import redisClient from "./redisClient.js";

export async function invalidateCache(pattern) {
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
      console.log(`[Cache] Invalidated ${keys.length} keys matching ${pattern}`);
    }
  } catch (err) {
    console.error("Cache invalidation error:", err);
  }
}

// for example: invalidateCache('/users/123*') would clear all cached data for user 123