import { CollectedMetrics } from './metrics-collector';

/**
 * Baseline metrics captured from a healthy environment.
 */
export interface BaselineMetrics {
  avgResponseTimeMs: number;
  errorRate: number;        // 0-1
  availability: number;     // 0-1
}

/**
 * Result of a single chaos scenario including metrics and verdict.
 */
export interface ScenarioResult {
  name: string;
  description: string;
  parameters: Record<string, string>;
  metrics: {
    avgResponseTimeMs: number;
    errorRate: number;
    availability: number;
  };
  degradation: {
    responseTimeIncrease: string;
    errorRateChange: string;
    availabilityDrop: string;
  };
  verdict: 'resilient' | 'degraded' | 'failed';
}

/**
 * The full resilience scorecard produced after running all chaos scenarios.
 */
export interface ResilienceScorecard {
  generatedAt: string;
  baseline: BaselineMetrics;
  scenarios: ScenarioResult[];
  overallScore: number;     // 0-100
}

/**
 * Input for a single scenario to be evaluated.
 */
export interface ScenarioInput {
  name: string;
  description: string;
  parameters: Record<string, string>;
  metrics: CollectedMetrics;
}

/**
 * Determines the verdict for a scenario based on availability and response time degradation.
 *
 * - resilient: availability > 95% AND response time increase < 100%
 * - degraded: availability > 80% OR response time increase < 500%
 * - failed: otherwise
 */
function determineVerdict(
  availability: number,
  responseTimeIncreasePercent: number
): 'resilient' | 'degraded' | 'failed' {
  if (availability > 0.95 && responseTimeIncreasePercent < 100) {
    return 'resilient';
  }
  if (availability > 0.80 || responseTimeIncreasePercent < 500) {
    return 'degraded';
  }
  return 'failed';
}

/**
 * Calculates degradation percentages between baseline and scenario metrics.
 */
function calculateDegradation(
  baseline: BaselineMetrics,
  scenarioMetrics: CollectedMetrics
): { responseTimeIncrease: number; errorRateChange: number; availabilityDrop: number } {
  const responseTimeIncrease =
    baseline.avgResponseTimeMs > 0
      ? ((scenarioMetrics.avgResponseTimeMs - baseline.avgResponseTimeMs) / baseline.avgResponseTimeMs) * 100
      : 0;

  const errorRateChange =
    baseline.errorRate > 0
      ? ((scenarioMetrics.errorRate - baseline.errorRate) / baseline.errorRate) * 100
      : scenarioMetrics.errorRate > 0
        ? 100
        : 0;

  const availabilityDrop =
    baseline.availability > 0
      ? ((baseline.availability - scenarioMetrics.availability) / baseline.availability) * 100
      : 0;

  return { responseTimeIncrease, errorRateChange, availabilityDrop };
}

/**
 * Calculates the overall resilience score (0-100) based on scenario verdicts.
 * Each scenario contributes equally. resilient=100, degraded=50, failed=0.
 */
function calculateOverallScore(scenarios: ScenarioResult[]): number {
  if (scenarios.length === 0) return 0;

  const scoreMap: Record<string, number> = {
    resilient: 100,
    degraded: 50,
    failed: 0,
  };

  const totalScore = scenarios.reduce(
    (sum, scenario) => sum + scoreMap[scenario.verdict],
    0
  );

  return Math.round(totalScore / scenarios.length);
}

/**
 * Generates a ResilienceScorecard from baseline metrics and scenario results.
 *
 * @param baseline - Metrics collected from the healthy environment
 * @param scenarioInputs - Array of scenario inputs with their collected metrics
 * @returns A complete ResilienceScorecard JSON structure
 */
export function generateScorecard(
  baseline: BaselineMetrics,
  scenarioInputs: ScenarioInput[]
): ResilienceScorecard {
  const scenarios: ScenarioResult[] = scenarioInputs.map((input) => {
    const degradation = calculateDegradation(baseline, input.metrics);
    const verdict = determineVerdict(input.metrics.availability, degradation.responseTimeIncrease);

    return {
      name: input.name,
      description: input.description,
      parameters: input.parameters,
      metrics: {
        avgResponseTimeMs: input.metrics.avgResponseTimeMs,
        errorRate: input.metrics.errorRate,
        availability: input.metrics.availability,
      },
      degradation: {
        responseTimeIncrease: `${degradation.responseTimeIncrease.toFixed(1)}%`,
        errorRateChange: `${degradation.errorRateChange.toFixed(1)}%`,
        availabilityDrop: `${degradation.availabilityDrop.toFixed(1)}%`,
      },
      verdict,
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    baseline,
    scenarios,
    overallScore: calculateOverallScore(scenarios),
  };
}

export default generateScorecard;
