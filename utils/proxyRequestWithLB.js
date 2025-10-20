import logger from "./logger.js";
import axios from "axios";
import { proxyRequest } from "./proxyRequest.js";

const SERVICE_DISCOVERY_URL =
  process.env.SERVICE_DISCOVERY_URL || "http://service_discovery:8500";

class LoadBalancer {
  constructor() {
    this.roundRobinIndex = {}; // serviceName -> currentIndex
    this.instanceCache = {}; // serviceName -> { instances: [], lastFetch: timestamp }
    this.cacheTTL = 5000; // Cache instances for 5 seconds
  }

  async getServiceInstances(serviceName) {
    const now = Date.now();
    const cached = this.instanceCache[serviceName];

    // return cached instances if still valid
    if (cached && now - cached.lastFetch < this.cacheTTL) {
      return cached.instances;
    }

    try {
      const response = await axios.get(
        `${SERVICE_DISCOVERY_URL}/services/${serviceName}`,
        { timeout: 3000 }
      );

      if (response.data.status === "success" && response.data.instances) {
        // only healthy instances
        const healthyInstances = response.data.instances
          .filter((instance) => instance.health?.healthy !== false)
          .map((instance) => instance.url);

        this.instanceCache[serviceName] = {
          instances: healthyInstances,
          lastFetch: now,
        };

        logger.debug(
          `[Load Balancer] Fetched ${healthyInstances.length} healthy instance(s) for ${serviceName}`
        );

        return healthyInstances;
      }

      logger.warn(
        `[Load Balancer] No instances found for ${serviceName} in Service Discovery`
      );
      return [];
    } catch (error) {
      logger.error(
        `[Load Balancer] Failed to fetch instances for ${serviceName}: ${error.message}`
      );
      // return cached instances as fallback
      return cached?.instances || [];
    }
  }

  // next instance using Round-Robin algorithm
  async getNextInstance(serviceName) {
    const instances = await this.getServiceInstances(serviceName);

    if (!instances || instances.length === 0) {
      throw new Error(`No healthy instances available for ${serviceName}`);
    }

    // Initialize index for new services
    if (!(serviceName in this.roundRobinIndex)) {
      this.roundRobinIndex[serviceName] = 0;
    }

    // Get current instance
    const currentIndex = this.roundRobinIndex[serviceName];
    const selectedInstance = instances[currentIndex];

    // Update index for next request (round-robin)
    this.roundRobinIndex[serviceName] = (currentIndex + 1) % instances.length;

    logger.debug(
      `[Load Balancer] Selected instance ${currentIndex + 1}/${
        instances.length
      } for ${serviceName}: ${selectedInstance}`
    );

    return selectedInstance;
  }
}

// Singleton instance
const loadBalancer = new LoadBalancer();

export async function proxyWithLoadBalancer(
  res,
  serviceName,
  path,
  options = {}
) {
  try {
    const instanceUrl = await loadBalancer.getNextInstance(serviceName);

    const targetUrl = `${instanceUrl}${path}`;

    logger.info(
      `[Gateway Load Balancer] Routing ${serviceName}${path} -> ${instanceUrl}`
    );

    const axiosConfig = {
      method: options.method || 'GET',
      url: targetUrl,
      headers: options.headers || {},
      timeout: options.timeout || 30000,
      validateStatus: (status) => status < 600
    };

    if (options.body) {
      if (typeof options.body === 'string') {
        axiosConfig.data = options.body;
      } else {
        axiosConfig.data = options.body;
      }
    }

    const response = await axios(axiosConfig);

    if (options.returnResponse) {
      return response;
    }

    res.status(response.status).json(response.data);
  } catch (error) {
    logger.error(
      `[Gateway Load Balancer] Failed to route to ${serviceName}: ${error.message}`
    );
    
    if (error.response) {
      if (options.returnResponse) {
        throw error;
      }
      return res.status(error.response.status).json(error.response.data);
    }
    
    const statusCode = 503;
    const errorResponse = {
      status: "error",
      message: `Service ${serviceName} unavailable - no healthy instances`,
      error: error.message,
    };

    if (options.returnResponse) {
      const err = new Error(errorResponse.message);
      err.response = { status: statusCode, data: errorResponse };
      throw err;
    }

    return res.status(statusCode).json(errorResponse);
  }
}

export function getLoadBalancerStats() {
  return {
    cachedServices: Object.keys(loadBalancer.instanceCache).length,
    roundRobinState: loadBalancer.roundRobinIndex,
    cache: Object.keys(loadBalancer.instanceCache).reduce(
      (acc, serviceName) => {
        const cached = loadBalancer.instanceCache[serviceName];
        acc[serviceName] = {
          instanceCount: cached.instances.length,
          lastFetch: new Date(cached.lastFetch).toISOString(),
        };
        return acc;
      },
      {}
    ),
  };
}

export default {
  proxyWithLoadBalancer,
  getLoadBalancerStats,
};
