import axios from 'axios';
import logger from "./logger.js";

export class BrokerClient {
  constructor(config) {
    this.serviceName = config.serviceName;
    this.brokerUrl = config.brokerUrl || 'http://message_broker:5000';
    this.requestTimeout = config.requestTimeout || 10000;
    this.pendingRequests = new Map();
    this.isPolling = false;
  }

  async initialize() {
    await this.register();
    this.startPolling();
    this.startHeartbeat();
    logger.info(`[BrokerClient] Gateway initialized`);
  }

  async register() {
    try {
      await axios.post(`${this.brokerUrl}/services/register`, {
        name: this.serviceName, 
        metadata: { type: 'gateway' }
      });
      logger.info(`[BrokerClient] Successfully registered with message broker`);
    } catch (error) {
      if (error.response?.status === 409) {
        logger.info(`[BrokerClient] Service already registered`);
      } else {
        logger.error(`[BrokerClient] Registration failed: ${error.message}`, {
        status: error.response?.status,
        responseData: error.response?.data,
        requestData: { serviceName: this.serviceName, metadata: { type: 'gateway' } }
      });
        throw error;
      }
    }
  }

  startHeartbeat() {
    setInterval(async () => {
      try {
        await axios.post(`${this.brokerUrl}/services/${this.serviceName}/heartbeat`);
      } catch (e) {
        this.register().catch(() => {});
      }
    }, 60000);
  }

  startPolling() {
    if (this.isPolling) return;
    this.isPolling = true;

    const poll = async () => {
      try {
        const res = await axios.get(`${this.brokerUrl}/messages/receive/${this.serviceName}`);
        if (res.status === 200 && res.data.message) {
          this.handleMessage(res.data.message);
        }
      } catch (e) {
        if (e.response?.status === 404) this.register();
      }
      setTimeout(poll, 500);
    };
    poll();
  }

  handleMessage(msgWrapper) {
    const msg = msgWrapper.content;
    if (msg.isResponse && msg.correlationId) {
      const pending = this.pendingRequests.get(msg.correlationId);
      if (pending) {
        clearTimeout(pending.timeoutTimer);
        if (msg.data && msg.data.status === 'error') {
            pending.reject(msg.data); 
        } else {
            pending.resolve(msg.data);
        }
        this.pendingRequests.delete(msg.correlationId);
      }
    }
  }

  async sendRequest(targetService, action, data, timeout = 10000) {
    const correlationId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    
    const message = {
      from: this.serviceName,
      to: targetService,
      action,
      data,
      timestamp: Date.now(),
      correlationId,
      replyTo: this.serviceName,
      isResponse: false
    };

    return new Promise((resolve, reject) => {
      const timeoutTimer = setTimeout(() => {
        this.pendingRequests.delete(correlationId);
        reject({ status: 504, message: `Gateway Timeout: ${targetService} did not respond` });
      }, timeout);

      this.pendingRequests.set(correlationId, { resolve, reject, timeoutTimer });

      axios.post(`${this.brokerUrl}/messages/send`, { targetService, message })
        .catch(err => {
          clearTimeout(timeoutTimer);
          this.pendingRequests.delete(correlationId);
          reject({ status: 503, message: `Broker unavailable` });
        });
    });
  }
}

export const brokerClient = new BrokerClient({
  serviceName: 'api_gateway',
  brokerUrl: process.env.MESSAGE_BROKER_URL || 'http://message_broker:5000'
});

export default brokerClient;