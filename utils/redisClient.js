import { createClient } from "redis";

const redisClient = createClient({ url: "redis://" + process.env.REDIS_GAME_HOST + ":" + process.env.REDIS_GAME_PORT || "redis://redis_gateway:6379" });

redisClient.on("error", (err) => console.error("Redis Client Error", err));

redisClient.connect();

export default redisClient;