import { ToxiproxyClient, latencyScenario } from './helpers/toxiproxy-client';
import { collectMetrics, CollectedMetrics } from './helpers/metrics-collector';

/**
 * Latency Chaos Scenario: Adds 500ms+ latency toxic to user-service proxy.
 * Measures the impact of network latency on api-gateway → user-service communication.
 */

const API_GATEWAY_URL = process.env.API_GATEWAY_URL || 'http://localhost:3000';
const TOXIPROXY_URL = process.env.TOXIPROXY_URL || 'http://localhost:8474';
const ITERATIONS = 20;
const PROXY_NAME = 'user-service-proxy';

export interface LatencyScenarioResult {
  metrics: CollectedMetrics;
  scenarioName: string;
  description: string;
  parameters: Record<string, string>;
}

/**
 * Runs the latency chaos scenario:
 * 1. Adds 500ms+ latency toxic to user-service proxy
 * 2. Collects metrics during chaos
 * 3. Removes toxic after test
 */
export async function runLatencyScenario(): Promise<LatencyScenarioResult> {
  const client = new ToxiproxyClient(TOXIPROXY_URL);

  console.log('=== Latency Chaos Scenario ===');
  console.log(`Injecting ${latencyScenario.attributes.latency}ms latency (±${latencyScenario.attributes.jitter}ms jitter)`);
  console.log(`Target proxy: ${PROXY_NAME}`);
  console.log('');

  try {
    // Add latency toxic to user-service proxy
    console.log('Adding latency toxic...');
    await client.addToxic(PROXY_NAME, latencyScenario);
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
      scenarioName: 'Latency Injection',
      description: 'Adds 500ms+ network latency to user-service proxy to simulate slow network conditions',
      parameters: {
        latency: `${latencyScenario.attributes.latency}ms`,
        jitter: `${latencyScenario.attributes.jitter}ms`,
        stream: latencyScenario.stream,
        toxicity: `${latencyScenario.toxicity}`,
      },
    };
  } finally {
    // Remove toxic after test
    console.log('Removing latency toxic...');
    try {
      await client.removeToxic(PROXY_NAME, latencyScenario.name);
      console.log('Toxic removed successfully.');
    } catch (error) {
      console.warn('Warning: Failed to remove toxic (may not exist):', (error as Error).message);
    }
    console.log('=== Latency Scenario Complete ===');
  }
}

// Run if executed directly
if (require.main === module) {
  runLatencyScenario()
    .then((result) => {
      console.log('\nScenario Result:');
      console.log(JSON.stringify(result, null, 2));
    })
    .catch((error) => {
      console.error('Latency scenario failed:', error.message);
      process.exit(1);
    });
}
