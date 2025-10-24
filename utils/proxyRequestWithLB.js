import logger from "./logger.js";
import axios from "axios";
import { proxyRequest } from "./proxyRequest.js";

const SERVICE_DISCOVERY_URL =
  process.env.SERVICE_DISCOVERY_URL || "http://service_discovery:8500";

class LoadBalancer {
  constructor() {
    this.roundRobinIndex = {}; // serviceName -> currentIndex
    this.instanceCache = {}; // serviceName -> { instances: [], lastFetch: timestamp }
    this.loadBalancerHealthData = {}; // serviceName -> instance metrics
    this.cacheTTL = 5000; // Cache instances for 5 seconds

    // periodically refresh health metrics from service discovery
    this.refreshHealthData();
    setInterval(() => this.refreshHealthData(), 5000);
  }

  async refreshHealthData() {
    try {
      const response = await axios.get(`${SERVICE_DISCOVERY_URL}/health/statistics`);
      const services = response.data.statistics?.services || {};
      this.loadBalancerHealthData = services;
      logger.debug(`[Load Balancer] Refreshed service health data`);
    } catch (err) {
      logger.warn(`[Load Balancer] Failed to refresh health data: ${err.message}`);
    }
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

    // try to use health metrics for least-loaded routing
    const serviceMetrics = this.loadBalancerHealthData[serviceName];
    if (serviceMetrics) {
      const instanceMetrics = instances.map((url) => {
        const history = serviceMetrics.instances.find((i) => i.url === url);
        return { url, activeRequests: history?.metrics?.activeRequests || 0 };
      });

      // pick the instance with lowest activeRequests
      instanceMetrics.sort((a, b) => a.activeRequests - b.activeRequests);
      const selected = instanceMetrics[0].url;

      logger.debug(`[Load Balancer] Selected least-loaded instance for ${serviceName}: ${selected}`);
      return selected;
    }

    // fallback to round-robin if metrics not available
    if (!(serviceName in this.roundRobinIndex)) this.roundRobinIndex[serviceName] = 0;
    const idx = this.roundRobinIndex[serviceName];
    const selected = instances[idx];
    this.roundRobinIndex[serviceName] = (idx + 1) % instances.length;

    logger.debug(`[Load Balancer] Round-robin selected instance for ${serviceName}: ${selected}`);
    return selected;
  }

  getLoadBalancerStats() {
    return {
      cachedServices: Object.keys(this.instanceCache).length,
      roundRobinState: this.roundRobinIndex,
      healthData: this.loadBalancerHealthData,
    };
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
