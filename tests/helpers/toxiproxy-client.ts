import axios, { AxiosInstance } from 'axios';

/**
 * Toxic type definitions for Toxiproxy failure injection.
 */
export interface LatencyToxic {
  type: 'latency';
  name: string;
  stream: 'upstream' | 'downstream';
  toxicity: number;
  attributes: {
    latency: number;   // milliseconds
    jitter: number;    // milliseconds
  };
}

export interface ResetPeerToxic {
  type: 'reset_peer';
  name: string;
  stream: 'upstream' | 'downstream';
  toxicity: number;
  attributes: {
    timeout: number;   // milliseconds before reset
  };
}

export interface BandwidthToxic {
  type: 'bandwidth';
  name: string;
  stream: 'upstream' | 'downstream';
  toxicity: number;
  attributes: {
    rate: number;      // KB/s
  };
}

export type Toxic = LatencyToxic | ResetPeerToxic | BandwidthToxic;

export interface ProxyConfig {
  name: string;
  listen: string;
  upstream: string;
  enabled?: boolean;
}

export interface ProxyInfo {
  name: string;
  listen: string;
  upstream: string;
  enabled: boolean;
  toxics: Toxic[];
}

/**
 * ToxiproxyClient wraps the Toxiproxy HTTP API for managing proxies and toxics.
 *
 * Usage:
 *   const client = new ToxiproxyClient('http://localhost:8474');
 *   await client.createProxy('user-service', '0.0.0.0:9001', 'user-service:3001');
 *   await client.addToxic('user-service', latencyScenario);
 *   await client.removeToxic('user-service', 'user-service-latency');
 *   await client.reset();
 */
export class ToxiproxyClient {
  private client: AxiosInstance;

  constructor(baseUrl: string = 'http://localhost:8474') {
    this.client = axios.create({
      baseURL: baseUrl,
      timeout: 5000,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  /**
   * Create a new proxy in Toxiproxy.
   */
  async createProxy(name: string, listen: string, upstream: string): Promise<ProxyInfo> {
    const response = await this.client.post('/proxies', {
      name,
      listen,
      upstream,
      enabled: true,
    });
    return response.data;
  }

  /**
   * Get information about an existing proxy.
   */
  async getProxy(name: string): Promise<ProxyInfo> {
    const response = await this.client.get(`/proxies/${name}`);
    return response.data;
  }

  /**
   * List all configured proxies.
   */
  async listProxies(): Promise<Record<string, ProxyInfo>> {
    const response = await this.client.get('/proxies');
    return response.data;
  }

  /**
   * Delete a proxy by name.
   */
  async deleteProxy(name: string): Promise<void> {
    await this.client.delete(`/proxies/${name}`);
  }

  /**
   * Add a toxic to a proxy to simulate a failure condition.
   */
  async addToxic(proxyName: string, toxic: Toxic): Promise<Toxic> {
    const response = await this.client.post(`/proxies/${proxyName}/toxics`, toxic);
    return response.data;
  }

  /**
   * Remove a toxic from a proxy by toxic name.
   */
  async removeToxic(proxyName: string, toxicName: string): Promise<void> {
    await this.client.delete(`/proxies/${proxyName}/toxics/${toxicName}`);
  }

  /**
   * List all toxics on a proxy.
   */
  async listToxics(proxyName: string): Promise<Toxic[]> {
    const response = await this.client.get(`/proxies/${proxyName}/toxics`);
    return response.data;
  }

  /**
   * Reset all proxies — removes all toxics and re-enables all proxies.
   * Useful for cleanup between test scenarios.
   */
  async reset(): Promise<void> {
    await this.client.post('/reset');
  }

  /**
   * Set up the default proxies for the chaos-resilience-tests topology.
   * Creates proxies for user-service and order-service.
   */
  async setupDefaultProxies(): Promise<void> {
    await this.createProxy('user-service-proxy', '0.0.0.0:9001', 'user-service:3001');
    await this.createProxy('order-service-proxy', '0.0.0.0:9002', 'order-service:3002');
  }
}

// ─── Failure Scenario Definitions ────────────────────────────────────────────

/**
 * Latency scenario: Adds 500ms+ latency to user-service proxy.
 * Simulates network delay between api-gateway and user-service.
 */
export const latencyScenario: LatencyToxic = {
  type: 'latency',
  name: 'user-service-latency',
  stream: 'downstream',
  toxicity: 1.0,
  attributes: {
    latency: 500,
    jitter: 100,
  },
};

/**
 * Connection reset scenario: Resets connections to order-service proxy.
 * Simulates abrupt connection termination.
 */
export const connectionResetScenario: ResetPeerToxic = {
  type: 'reset_peer',
  name: 'order-service-reset',
  stream: 'downstream',
  toxicity: 1.0,
  attributes: {
    timeout: 0,
  },
};

/**
 * Bandwidth limitation scenario: Limits bandwidth to 1KB/s on user-service proxy.
 * Simulates severely constrained network throughput.
 */
export const bandwidthScenario: BandwidthToxic = {
  type: 'bandwidth',
  name: 'user-service-bandwidth',
  stream: 'downstream',
  toxicity: 1.0,
  attributes: {
    rate: 1,
  },
};

export default ToxiproxyClient;
