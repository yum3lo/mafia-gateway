import axios from 'axios';
import logger from "./logger.js";

export class BrokerClient {
  constructor(config = {}) {
    this.serviceName = config.serviceName || 'gateway';
    this.serviceUrl = config.serviceUrl || 'http://gateway:3000';
    this.brokerUrl = config.brokerUrl || process.env.MESSAGE_BROKER_URL || 'http://message_broker:5000';
    this.sdUrl = 'http://service_discovery:8500';
    this.requestTimeout = config.requestTimeout || 10000;
    this.pendingRequests = new Map();
  }

  async initialize() {
    await this.register();
    logger.info(`[BrokerClient] Gateway initialized (serviceName=${this.serviceName}, serviceUrl=${this.serviceUrl})`);
  }

  async register() {
    try {
      await axios.post(`${this.sdUrl}/register`, {
        name: this.serviceName,
        url: this.serviceUrl,
        topics: [this.serviceName]
      });
      logger.info(`[BrokerClient] Successfully registered with message broker`);
    } catch (error) {
      if (error.response?.status !== 409) {
        logger.error(`[BrokerClient] Registration failed: ${error.message}`);
      }
    }
  }

  // the broker pushes messages here (POST /events)
  async handleWebhookEntry(payload) {
    const msg = payload.message || payload; 
    const { correlationId, data, error } = msg;

    // if a pending request with this id, it is a response
    if (correlationId) {
      const pending = this.pendingRequests.get(correlationId);
      
      if (pending) {
        clearTimeout(pending.timeoutTimer);
        this.pendingRequests.delete(correlationId);
        
        if (error) {
          pending.reject(new Error(error));
        } else {
          pending.resolve(data);
        }
        return { status: 'resolved' };
      }
    }

    return { status: 'ignored' };
  }

  async sendRequest(targetService, action, data, timeout = 10000) {
    const correlationId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    
    const messagePayload = {
      from: this.serviceName,
      action,
      data,
      timestamp: Date.now(),
      correlationId
    };

    return new Promise((resolve, reject) => {
      const timeoutTimer = setTimeout(() => {
        this.pendingRequests.delete(correlationId);
        reject({ status: 504, message: `Gateway Timeout: ${targetService} did not respond` });
      }, timeout);

      this.pendingRequests.set(correlationId, { resolve, reject, timeoutTimer });

      axios.post(`${this.brokerUrl}/publish`, { 
        topic: targetService, 
        message: messagePayload 
      }).catch(err => {
        clearTimeout(timeoutTimer);
        this.pendingRequests.delete(correlationId);
        reject({ status: 503, message: `Broker unavailable: ${err.message}` });
      });
    });
  }
}

export const brokerClient = new BrokerClient({
  serviceName: 'gateway',
  serviceUrl: process.env.GATEWAY_URL || 'http://gateway:3000', 
  brokerUrl: process.env.MESSAGE_BROKER_URL || 'http://message_broker:5000'
});

export default brokerClient;