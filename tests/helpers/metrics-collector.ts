import axios from 'axios';

/**
 * Metrics collected from a series of requests to an endpoint.
 */
export interface CollectedMetrics {
  avgResponseTimeMs: number;
  errorRate: number;        // 0-1
  availability: number;     // 0-1
  totalRequests: number;
  successCount: number;
  failCount: number;
}

/**
 * Collects performance and reliability metrics by making N requests to an endpoint.
 * Records response time, success/failure for each request.
 *
 * @param endpoint - The full URL to send GET requests to
 * @param iterations - Number of requests to make
 * @returns Aggregated metrics from all requests
 */
export async function collectMetrics(
  endpoint: string,
  iterations: number
): Promise<CollectedMetrics> {
  const responseTimes: number[] = [];
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < iterations; i++) {
    const start = Date.now();
    try {
      const response = await axios.get(endpoint, { timeout: 10000 });
      const elapsed = Date.now() - start;
      responseTimes.push(elapsed);

      if (response.status >= 200 && response.status < 400) {
        successCount++;
      } else {
        failCount++;
      }
    } catch {
      const elapsed = Date.now() - start;
      responseTimes.push(elapsed);
      failCount++;
    }
  }

  const totalRequests = iterations;
  const avgResponseTimeMs =
    responseTimes.length > 0
      ? responseTimes.reduce((sum, t) => sum + t, 0) / responseTimes.length
      : 0;
  const errorRate = totalRequests > 0 ? failCount / totalRequests : 0;
  const availability = totalRequests > 0 ? successCount / totalRequests : 0;

  return {
    avgResponseTimeMs,
    errorRate,
    availability,
    totalRequests,
    successCount,
    failCount,
  };
}

export default collectMetrics;
