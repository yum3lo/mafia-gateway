import axios from 'axios';
import logger from "./logger.js";

export class BrokerClient {
  constructor(config = {}) {
    this.serviceName = config.serviceName || 'gateway';
    this.brokerUrl = config.brokerUrl || process.env.MESSAGE_BROKER_URL || 'http://message_broker:5000';
    this.requestTimeout = config.requestTimeout || 10000;
    this.pendingRequests = new Map();
    this.isPolling = false;

    const envUrl = config.serviceUrl || process.env.GATEWAY_URL;
    const port = process.env.GATEWAY_PORT || config.gatewayPort || 3000;
    this.serviceUrl = envUrl || `http://gateway:${port}`;
  }

  async initialize() {
    await this.register();
    this.startPolling();
    this.startHeartbeat();
    logger.info(`[BrokerClient] Gateway initialized (serviceName=${this.serviceName}, serviceUrl=${this.serviceUrl})`);
  }

  async register() {
    const payload = {
      serviceName: this.serviceName,
      serviceUrl: this.serviceUrl,
      endpoints: ['/events', '/health'],
      metadata: { type: 'gateway' },
      topics: []
    };

    try {
      await axios.post(`${this.brokerUrl}/services/register`, payload, { timeout: 5000 });
      logger.info(`[BrokerClient] Successfully registered with message broker`);
    } catch (error) {
      if (error.response?.status === 409) {
        logger.info(`[BrokerClient] Service already registered`);
      } else {
        logger.error(`[BrokerClient] Registration failed: ${error.message}`, {
          status: error.response?.status,
          responseData: error.response?.data,
          requestData: payload
        });
        throw error;
      }
    }
  }

  startHeartbeat() {
    setInterval(async () => {
      try {
        await axios.post(`${this.brokerUrl}/services/${this.serviceName}/heartbeat`, {
          serviceUrl: this.serviceUrl
        }, { timeout: 5000 });
      } catch (e) {
        logger.warn(`[BrokerClient] Heartbeat failed: ${e.message}. Attempting re-register.`);
        this.register().catch(err => logger.error(`[BrokerClient] Re-register after heartbeat failure failed: ${err.message}`));
      }
    }, 60000);
  }

  startPolling() {
    if (this.isPolling) return;
    this.isPolling = true;

    const poll = async () => {
      try {
        const res = await axios.get(`${this.brokerUrl}/messages/receive/${this.serviceName}`, { timeout: 10000 });
        if (res.status === 200 && res.data && res.data.message) {
          this.handleMessage(res.data.message);
        } else if (res.status === 204) {}
      } catch (e) {
        if (e.response?.status === 404) {
          logger.warn(`[BrokerClient] Gateway not registered at broker (404). Attempting register.`);
          this.register().catch(err => logger.error(`[BrokerClient] Register retry failed: ${err.message}`));
        } else {
          logger.debug(`[BrokerClient] Poll error: ${e.message}`);
        }
      } finally {
        setTimeout(poll, 500);
      }
    };

    poll();
  }

  handleMessage(msgWrapper) {
    const content = msgWrapper && msgWrapper.content ? msgWrapper.content : msgWrapper;
    const msg = content;

    if (msg && msg.isResponse && msg.correlationId) {
      const pending = this.pendingRequests.get(msg.correlationId);
      if (pending) {
        clearTimeout(pending.timeoutTimer);
        if (msg.data && msg.data.status === 'error') {
          pending.reject(msg.data);
        } else {
          pending.resolve(msg.data);
        }
        this.pendingRequests.delete(msg.correlationId);
      } else {
        logger.warn(`[BrokerClient] Received response for unknown correlationId: ${msg.correlationId}`);
      }
      return;
    }

    logger.debug(`[BrokerClient] Received non-response message: ${JSON.stringify(msg).slice(0, 200)}`);
  }

  async sendRequest(targetService, action, data, timeout = this.requestTimeout) {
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

      axios.post(`${this.brokerUrl}/messages/send`, { targetService, message }, { timeout: 5000 })
        .catch(err => {
          clearTimeout(timeoutTimer);
          this.pendingRequests.delete(correlationId);
          logger.error(`[BrokerClient] messages/send failed: ${err.message}`, { responseData: err.response?.data });
          reject({ status: 503, message: `Broker unavailable` });
        });
    });
  }

  async sendRequestToSubscribers(targetService, action, data, timeout = this.requestTimeout) {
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

    const topic = `${targetService}-requests`;

    return new Promise((resolve, reject) => {
      const timeoutTimer = setTimeout(() => {
        this.pendingRequests.delete(correlationId);
        reject({ status: 504, message: `Gateway Timeout: ${targetService} did not respond` });
      }, timeout);

      this.pendingRequests.set(correlationId, { resolve, reject, timeoutTimer });

      axios.post(`${this.brokerUrl}/publish`, { topic, message }, { timeout: 5000 })
        .then(() => {
          logger.debug(`[BrokerClient] Published request to topic ${topic} (correlationId=${correlationId})`);
        })
        .catch(err => {
          clearTimeout(timeoutTimer);
          this.pendingRequests.delete(correlationId);
          logger.error(`[BrokerClient] publish failed: ${err.message}`, { responseData: err.response?.data });
          reject({ status: 503, message: `Broker publish failed` });
        });
    });
  }

  cancelPendingRequest(correlationId, reason = { status: 499, message: 'Cancelled by gateway' }) {
    const pending = this.pendingRequests.get(correlationId);
    if (pending) {
      clearTimeout(pending.timeoutTimer);
      pending.reject(reason);
      this.pendingRequests.delete(correlationId);
      return true;
    }
    return false;
  }
}

export const brokerClient = new BrokerClient({
  serviceName: process.env.GATEWAY_SERVICE_NAME || 'gateway',
  brokerUrl: process.env.MESSAGE_BROKER_URL || 'http://message_broker:5000',
  gatewayPort: process.env.GATEWAY_PORT ? Number(process.env.GATEWAY_PORT) : 3000
});

export default brokerClient;
