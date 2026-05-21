import { ToxiproxyClient, bandwidthScenario } from './helpers/toxiproxy-client';
import { collectMetrics, CollectedMetrics } from './helpers/metrics-collector';

/**
 * Bandwidth Limitation Chaos Scenario: Adds 1KB/s bandwidth toxic to user-service proxy.
 * Measures the impact of severely constrained network throughput on api-gateway → user-service communication.
 */

const API_GATEWAY_URL = process.env.API_GATEWAY_URL || 'http://localhost:3000';
const TOXIPROXY_URL = process.env.TOXIPROXY_URL || 'http://localhost:8474';
const ITERATIONS = 20;
const PROXY_NAME = 'user-service-proxy';

export interface BandwidthScenarioResult {
  metrics: CollectedMetrics;
  scenarioName: string;
  description: string;
  parameters: Record<string, string>;
}

/**
 * Runs the bandwidth limitation chaos scenario:
 * 1. Adds 1KB/s bandwidth toxic to user-service proxy
 * 2. Collects metrics during chaos
 * 3. Removes toxic after test
 */
export async function runBandwidthScenario(): Promise<BandwidthScenarioResult> {
  const client = new ToxiproxyClient(TOXIPROXY_URL);

  console.log('=== Bandwidth Limitation Chaos Scenario ===');
  console.log(`Injecting bandwidth limit: ${bandwidthScenario.attributes.rate}KB/s`);
  console.log(`Target proxy: ${PROXY_NAME}`);
  console.log('');

  try {
    // Add bandwidth toxic to user-service proxy
    console.log('Adding bandwidth toxic...');
    await client.addToxic(PROXY_NAME, bandwidthScenario);
    console.log('Toxic added successfully.');
    console.log('');

    // Collect metrics during chaos
    console.log(`Collecting metrics (${ITERATIONS} requests to /users)...`);
    const metrics = await collectMetrics(`${API_GATEWAY_URL}/users`, ITERATIONS);
    console.log(`  Avg Response Time: ${metrics.avgResponseTimeMs.toFixed(2)}ms`);
    console.log(`  Error Rate: ${(metrics.errorRate * 100).toFixed(1)}%`);
    console.log(`  Availability: ${(metrics.availability * 100).toFixed(1)}%`);
    console.log(`  Success/Fail: ${metrics.successCount}/${metrics.failCount}`);
    console.log('');

    return {
      metrics,
      scenarioName: 'Bandwidth Limitation',
      description: 'Adds 1KB/s bandwidth toxic to user-service proxy to simulate severely constrained network throughput',
      parameters: {
        rate: `${bandwidthScenario.attributes.rate}KB/s`,
        stream: bandwidthScenario.stream,
        toxicity: `${bandwidthScenario.toxicity}`,
      },
    };
  } finally {
    // Remove toxic after test
    console.log('Removing bandwidth toxic...');
    try {
      await client.removeToxic(PROXY_NAME, bandwidthScenario.name);
      console.log('Toxic removed successfully.');
    } catch (error) {
      console.warn('Warning: Failed to remove toxic (may not exist):', (error as Error).message);
    }
    console.log('=== Bandwidth Scenario Complete ===');
  }
}

// Run if executed directly
if (require.main === module) {
  runBandwidthScenario()
    .then((result) => {
      console.log('\nScenario Result:');
      console.log(JSON.stringify(result, null, 2));
    })
    .catch((error) => {
      console.error('Bandwidth scenario failed:', error.message);
      process.exit(1);
    });
}
