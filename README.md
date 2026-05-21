<p align="center">
  <img src="https://raw.githubusercontent.com/USERNAME/portfolio-site/main/public/logo.svg" alt="QA Portfolio Logo" width="80" />
</p>

<p align="center">
  <a href="https://USERNAME.github.io">← Back to Portfolio</a> •
  <em>Font: Inter / JetBrains Mono</em>
</p>

<!-- CI Badge -->
![CI](https://img.shields.io/github/actions/workflow/status/USERNAME/chaos-resilience-tests/chaos-test.yml?style=flat-square&labelColor=1E293B&color=10B981&label=tests)

<h1 align="center">Chaos & Resilience Testing</h1>

<p align="center">
  Chaos engineering with Docker Compose and Toxiproxy — injecting real failure conditions into a microservice topology and measuring resilience through automated scorecards.
</p>

---

## Overview

This project demonstrates chaos engineering principles applied to a microservice architecture. Three Express.js services communicate through an API gateway, with Toxiproxy sitting between them to inject controlled failures. Each scenario measures how the system degrades under stress and produces a resilience scorecard with quantified verdicts.

The approach follows the chaos engineering discipline:

1. **Define steady state** — Capture baseline metrics from the healthy system
2. **Hypothesize** — Predict how the system should behave under failure
3. **Inject failure** — Apply controlled chaos via Toxiproxy toxics
4. **Measure impact** — Collect response time, error rate, and availability
5. **Generate scorecard** — Compare against baseline and assign verdicts

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Chaos Test Environment                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   ┌──────────────┐         ┌────────────┐    ┌──────────────┐  │
│   │              │────────▶│            │───▶│              │  │
│   │  API Gateway │         │ Toxiproxy  │    │ User Service │  │
│   │  (port 3000) │         │ (port 9001)│    │ (port 3001)  │  │
│   │              │         └────────────┘    └──────────────┘  │
│   │              │                                              │
│   │              │         ┌────────────┐    ┌──────────────┐  │
│   │              │────────▶│            │───▶│              │  │
│   │              │         │ Toxiproxy  │    │ Order Service │  │
│   │              │         │ (port 9002)│    │ (port 3002)  │  │
│   └──────────────┘         └────────────┘    └──────────────┘  │
│                                                                 │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │  Toxiproxy API (port 8474) — Controls failure injection  │  │
│   └──────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘

Traffic Flow (with chaos):

  API Gateway ──▶ Toxiproxy ──▶ User Service
       │              💥 latency / bandwidth
       │
       └────────▶ Toxiproxy ──▶ Order Service
                      💥 connection reset
```

The API Gateway routes requests to downstream services. In chaos mode, Toxiproxy intercepts all traffic and applies "toxics" — configurable failure conditions that simulate real-world network problems.

---

## Setup Instructions

### Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Docker | 20.10+ | Container runtime |
| Docker Compose | 2.0+ | Multi-container orchestration |
| Node.js | 18+ | Test runner and proxy setup scripts |
| npm | 9+ | Package management |

### Installation

```bash
# Clone the repository
git clone https://github.com/USERNAME/chaos-resilience-tests.git
cd chaos-resilience-tests

# Install dependencies
npm install
```

### Running the Chaos Tests

```bash
# 1. Start all services with Toxiproxy overlay
npm run chaos:up

# 2. Wait for services to be healthy, then configure proxies
npm run chaos:setup-proxies

# 3. Run individual scenarios
npx ts-node tests/baseline.test.ts
npx ts-node tests/latency.test.ts
npx ts-node tests/connection-reset.test.ts
npx ts-node tests/bandwidth.test.ts

# 4. Tear down when done
npm run chaos:down
```

### Running Without Chaos (Healthy Baseline Only)

```bash
# Start services without Toxiproxy
npm run services:up

# Run baseline test
npx ts-node tests/baseline.test.ts

# Tear down
npm run services:down
```

---

## Failure Scenarios

### 1. Latency Injection (500ms+)

| Parameter | Value |
|-----------|-------|
| Toxic type | `latency` |
| Target | user-service-proxy |
| Latency | 500ms |
| Jitter | ±100ms |
| Stream | downstream |

**Simulates:** Slow network conditions between the API gateway and user service. This models real-world scenarios like cross-region calls, congested networks, or overloaded upstream services.

**Expected impact:** Response times increase by 500ms+ per request. The system should remain available but with degraded performance. Timeouts may trigger if configured below the injected latency.

### 2. Connection Reset

| Parameter | Value |
|-----------|-------|
| Toxic type | `reset_peer` |
| Target | order-service-proxy |
| Timeout | 0ms (immediate) |
| Stream | downstream |

**Simulates:** Abrupt connection termination between the API gateway and order service. This models scenarios like service crashes, network partitions, or load balancer evictions.

**Expected impact:** All requests to the order service fail immediately. The system should handle connection errors gracefully — returning appropriate error responses rather than hanging or crashing.

### 3. Bandwidth Limitation (1KB/s)

| Parameter | Value |
|-----------|-------|
| Toxic type | `bandwidth` |
| Target | user-service-proxy |
| Rate | 1 KB/s |
| Stream | downstream |

**Simulates:** Severely constrained network throughput between the API gateway and user service. This models scenarios like saturated network links, throttled connections, or degraded infrastructure.

**Expected impact:** Responses arrive extremely slowly. Larger payloads may cause timeouts. The system should either degrade gracefully or trigger circuit breakers to fail fast.

---

## Resilience Scorecard

After running chaos scenarios, the scorecard generator produces a structured JSON report comparing each scenario's metrics against the healthy baseline.

### Scorecard Structure

```json
{
  "generatedAt": "2024-01-15T10:30:00.000Z",
  "baseline": {
    "avgResponseTimeMs": 45,
    "errorRate": 0,
    "availability": 1.0
  },
  "scenarios": [
    {
      "name": "Latency Injection",
      "verdict": "degraded",
      "metrics": { "avgResponseTimeMs": 580, "errorRate": 0, "availability": 1.0 },
      "degradation": {
        "responseTimeIncrease": "1188.9%",
        "errorRateChange": "0.0%",
        "availabilityDrop": "0.0%"
      }
    }
  ],
  "overallScore": 50
}
```

### Interpreting Verdicts

| Verdict | Criteria | Meaning |
|---------|----------|---------|
| **resilient** | Availability > 95% AND response time increase < 100% | System handles the failure with minimal impact. No user-facing degradation. |
| **degraded** | Availability > 80% OR response time increase < 500% | System continues operating but with noticeable performance loss. Users experience slower responses or partial failures. |
| **failed** | Neither resilient nor degraded criteria met | System cannot handle the failure condition. Significant outage or unacceptable degradation. Requires architectural changes. |

### Overall Score

The overall resilience score (0–100) is calculated by averaging scenario verdicts:

- **resilient** = 100 points
- **degraded** = 50 points
- **failed** = 0 points

A score of 100 means the system is resilient to all tested failure conditions. A score below 50 indicates critical resilience gaps that need attention.

### Metrics Explained

| Metric | Description | Healthy Range |
|--------|-------------|---------------|
| `avgResponseTimeMs` | Mean response time across all requests in the scenario | < 100ms |
| `errorRate` | Fraction of requests that returned errors (0–1) | 0 |
| `availability` | Fraction of requests that succeeded (0–1) | 1.0 |
| `responseTimeIncrease` | Percentage increase vs. baseline response time | < 100% |
| `errorRateChange` | Percentage change in error rate vs. baseline | 0% |
| `availabilityDrop` | Percentage decrease in availability vs. baseline | 0% |

---

## Project Structure

```
chaos-resilience-tests/
├── docker-compose.yml              # 3 services: gateway, user, order
├── docker-compose.toxiproxy.yml    # Toxiproxy overlay for chaos mode
├── services/
│   ├── api-gateway/                # Express.js gateway (port 3000)
│   ├── user-service/               # User microservice (port 3001)
│   └── order-service/              # Order microservice (port 3002)
├── tests/
│   ├── baseline.test.ts            # Healthy environment metrics
│   ├── latency.test.ts             # 500ms+ latency scenario
│   ├── connection-reset.test.ts    # Abrupt disconnection scenario
│   ├── bandwidth.test.ts           # 1KB/s throughput scenario
│   └── helpers/
│       ├── toxiproxy-client.ts     # Toxiproxy HTTP API wrapper
│       ├── metrics-collector.ts    # Request metrics aggregation
│       └── scorecard-generator.ts  # Resilience scorecard builder
├── package.json
├── tsconfig.json
├── .github/workflows/chaos-test.yml
└── README.md
```

---

## Tech Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| Docker Compose | 2.0+ | Multi-service orchestration |
| Toxiproxy | 2.7.0 | Network failure injection proxy |
| Express.js | 4.x | Microservice framework |
| TypeScript | 5.3 | Type-safe test code |
| Axios | 1.6 | HTTP client for metrics collection |
| ts-node | 10.9 | TypeScript execution without compilation |
| Node.js | 18+ | Runtime environment |
| GitHub Actions | — | Continuous integration |

---

## CI/CD

The CI workflow validates that all TypeScript code compiles correctly on every push to `main`. Full chaos tests require Docker services running, so CI focuses on code quality verification.

See [`.github/workflows/chaos-test.yml`](.github/workflows/chaos-test.yml) for the full configuration.

---

<p align="center">
  <a href="https://USERNAME.github.io">← Back to Portfolio</a>
</p>
