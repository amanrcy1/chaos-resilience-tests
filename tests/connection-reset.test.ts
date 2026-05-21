import { ToxiproxyClient, connectionResetScenario } from './helpers/toxiproxy-client';
import { collectMetrics, CollectedMetrics } from './helpers/metrics-collector';

/**
 * Connection Reset Chaos Scenario: Adds reset_peer toxic to order-service proxy.
 * Measures the impact of abrupt connection termination on api-gateway → order-service communication.
 */

const API_GATEWAY_URL = process.env.API_GATEWAY_URL || 'http://localhost:3000';
const TOXIPROXY_URL = process.env.TOXIPROXY_URL || 'http://localhost:8474';
const ITERATIONS = 20;
const PROXY_NAME = 'order-service-proxy';

export interface ConnectionResetScenarioResult {
  metrics: CollectedMetrics;
  scenarioName: string;
  description: string;
  parameters: Record<string, string>;
}

/**
 * Runs the connection reset chaos scenario:
 * 1. Adds reset_peer toxic to order-service proxy
 * 2. Collects metrics during chaos
 * 3. Removes toxic after test
 */
export async function runConnectionResetScenario(): Promise<ConnectionResetScenarioResult> {
  const client = new ToxiproxyClient(TOXIPROXY_URL);

  console.log('=== Connection Reset Chaos Scenario ===');
  console.log(`Injecting reset_peer toxic (timeout: ${connectionResetScenario.attributes.timeout}ms)`);
  console.log(`Target proxy: ${PROXY_NAME}`);
  console.log('');

  try {
    // Add reset_peer toxic to order-service proxy
    console.log('Adding reset_peer toxic...');
    await client.addToxic(PROXY_NAME, connectionResetScenario);
    console.log('Toxic added successfully.');
    console.log('');

    // Collect metrics during chaos
    console.log(`Collecting metrics (${ITERATIONS} requests to /orders)...`);
    const metrics = await collectMetrics(`${API_GATEWAY_URL}/orders`, ITERATIONS);
    console.log(`  Avg Response Time: ${metrics.avgResponseTimeMs.toFixed(2)}ms`);
    console.log(`  Error Rate: ${(metrics.errorRate * 100).toFixed(1)}%`);
    console.log(`  Availability: ${(metrics.availability * 100).toFixed(1)}%`);
    console.log(`  Success/Fail: ${metrics.successCount}/${metrics.failCount}`);
    console.log('');

    return {
      metrics,
      scenarioName: 'Connection Reset',
      description: 'Adds reset_peer toxic to order-service proxy to simulate abrupt connection termination',
      parameters: {
        timeout: `${connectionResetScenario.attributes.timeout}ms`,
        stream: connectionResetScenario.stream,
        toxicity: `${connectionResetScenario.toxicity}`,
      },
    };
  } finally {
    // Remove toxic after test
    console.log('Removing reset_peer toxic...');
    try {
      await client.removeToxic(PROXY_NAME, connectionResetScenario.name);
      console.log('Toxic removed successfully.');
    } catch (error) {
      console.warn('Warning: Failed to remove toxic (may not exist):', (error as Error).message);
    }
    console.log('=== Connection Reset Scenario Complete ===');
  }
}

// Run if executed directly
if (require.main === module) {
  runConnectionResetScenario()
    .then((result) => {
      console.log('\nScenario Result:');
      console.log(JSON.stringify(result, null, 2));
    })
    .catch((error) => {
      console.error('Connection reset scenario failed:', error.message);
      process.exit(1);
    });
}
