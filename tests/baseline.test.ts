import { collectMetrics, CollectedMetrics } from './helpers/metrics-collector';

/**
 * Baseline test: Collects metrics from the healthy environment (no failure injection).
 * Records response time, error rate, and availability for api-gateway endpoints.
 * These baseline metrics are used for comparison with chaos scenarios.
 */

const API_GATEWAY_URL = process.env.API_GATEWAY_URL || 'http://localhost:3000';
const ITERATIONS = 20;

export interface BaselineResults {
  users: CollectedMetrics;
  orders: CollectedMetrics;
}

/**
 * Runs baseline metrics collection against the healthy api-gateway.
 * Makes requests to /users and /orders endpoints and records performance data.
 */
export async function runBaselineTest(): Promise<BaselineResults> {
  console.log('=== Baseline Test: Healthy Environment ===');
  console.log(`Target: ${API_GATEWAY_URL}`);
  console.log(`Iterations per endpoint: ${ITERATIONS}`);
  console.log('');

  // Collect metrics for /users endpoint
  console.log('Collecting metrics for /users endpoint...');
  const usersMetrics = await collectMetrics(`${API_GATEWAY_URL}/users`, ITERATIONS);
  console.log(`  Avg Response Time: ${usersMetrics.avgResponseTimeMs.toFixed(2)}ms`);
  console.log(`  Error Rate: ${(usersMetrics.errorRate * 100).toFixed(1)}%`);
  console.log(`  Availability: ${(usersMetrics.availability * 100).toFixed(1)}%`);
  console.log(`  Success/Fail: ${usersMetrics.successCount}/${usersMetrics.failCount}`);
  console.log('');

  // Collect metrics for /orders endpoint
  console.log('Collecting metrics for /orders endpoint...');
  const ordersMetrics = await collectMetrics(`${API_GATEWAY_URL}/orders`, ITERATIONS);
  console.log(`  Avg Response Time: ${ordersMetrics.avgResponseTimeMs.toFixed(2)}ms`);
  console.log(`  Error Rate: ${(ordersMetrics.errorRate * 100).toFixed(1)}%`);
  console.log(`  Availability: ${(ordersMetrics.availability * 100).toFixed(1)}%`);
  console.log(`  Success/Fail: ${ordersMetrics.successCount}/${ordersMetrics.failCount}`);
  console.log('');

  console.log('=== Baseline Test Complete ===');

  return {
    users: usersMetrics,
    orders: ordersMetrics,
  };
}

/**
 * Computes combined baseline metrics from individual endpoint results.
 * Averages response times and rates across all measured endpoints.
 */
export function computeBaselineMetrics(results: BaselineResults): {
  avgResponseTimeMs: number;
  errorRate: number;
  availability: number;
} {
  const avgResponseTimeMs =
    (results.users.avgResponseTimeMs + results.orders.avgResponseTimeMs) / 2;
  const errorRate = (results.users.errorRate + results.orders.errorRate) / 2;
  const availability = (results.users.availability + results.orders.availability) / 2;

  return { avgResponseTimeMs, errorRate, availability };
}

// Run if executed directly
if (require.main === module) {
  runBaselineTest()
    .then((results) => {
      const baseline = computeBaselineMetrics(results);
      console.log('Combined Baseline Metrics:');
      console.log(JSON.stringify(baseline, null, 2));
    })
    .catch((error) => {
      console.error('Baseline test failed:', error.message);
      process.exit(1);
    });
}
