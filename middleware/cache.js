import redisClient from "../utils/redisClient.js";

export async function cache(req, res, next) {
  const key = req.originalUrl;

  try {
    const cachedData = await redisClient.get(key);
    if (cachedData) {
      console.log(`[Cache] HIT for ${key}`);
      return res.json(JSON.parse(cachedData));
    }

    console.log(`[Cache] MISS for ${key}`);
    const originalJson = res.json.bind(res);
    res.json = (data) => {
      redisClient.setEx(key, 120, JSON.stringify(data)); // TTL 120 seconds
      return originalJson(data);
    };
  } catch (err) {
    console.error("Cache middleware error:", err);
  }

  next();
}
