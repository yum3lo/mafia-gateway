import { createClient } from 'redis';
import ConsistentHash from './consistentHash.js';
import logger from './logger.js';

class ShardedRedisClient {
  constructor(connectionStrings) {
    // initializing the ring
    this.hasher = new ConsistentHash(connectionStrings);
    this.clients = new Map(); // url -> redisClient

    // connecting to all Redis instances
    connectionStrings.forEach(url => {
      const client = createClient({
        url: `redis://${url}`
      });

      client.on('error', (err) => logger.error(`[Gateway] Redis Error (${url}):`, err));
      client.on('connect', () => logger.info(`[Gateway] Connected to Redis node: ${url}`));

      client.connect();
      this.clients.set(url, client);
    });
  }

  // helper to get the correct client for a key
  getClientForKey(key) {
    const nodeUrl = this.hasher.getNode(key);
    return this.clients.get(nodeUrl);
  }
  
  async set(key, value, options) {
    const client = this.getClientForKey(key);
    logger.debug(`[Sharding] Key '${key}' -> Node '${this.hasher.getNode(key)}'`);
    return await client.set(key, value, options);
  }

  async get(key) {
    const client = this.getClientForKey(key);
    return await client.get(key);
  }

  async del(key) {
    const client = this.getClientForKey(key);
    return await client.del(key);
  }

  async exists(key) {
    const client = this.getClientForKey(key);
    return await client.exists(key);
  }
  
  async setEx(key, seconds, value) {
    const client = this.getClientForKey(key);
    return await client.set(key, value, { EX: seconds });
  }

  // for ZSET commands (timers) used in Game Service
  async zAdd(key, member) {
    const client = this.getClientForKey(key);
    return await client.zAdd(key, member);
  }

  async zRem(key, member) {
    const client = this.getClientForKey(key);
    return await client.zRem(key, member);
  }

  async zRangeByScore(key, min, max) {
    const client = this.getClientForKey(key);
    return await client.zRangeByScore(key, min, max);
  }

  // for List commands (queues)
  async rPush(key, value) {
    const client = this.getClientForKey(key);
    return await client.rPush(key, value);
  }

  async lRange(key, start, end) {
    const client = this.getClientForKey(key);
    return await client.lRange(key, start, end);
  }
  
  // aggregates keys from all nodes for SCAN
  async keys(pattern) {
    let allKeys = [];
    for (const [url, client] of this.clients.entries()) {
      const nodeKeys = await client.keys(pattern);
      allKeys = [...allKeys, ...nodeKeys];
    }
    return allKeys;
  }
}

const nodes = (process.env.REDIS_NODES || 'localhost:6379').split(',');
const shardedClient = new ShardedRedisClient(nodes);

export default shardedClient;