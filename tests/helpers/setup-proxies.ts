import ToxiproxyClient from './toxiproxy-client';

/**
 * Setup script to initialize Toxiproxy proxies after containers are running.
 * Run with: npx ts-node tests/helpers/setup-proxies.ts
 *
 * This creates the proxy entries in Toxiproxy that route traffic from
 * api-gateway through toxiproxy to the backend services.
 */
async function setupProxies(): Promise<void> {
  const client = new ToxiproxyClient('http://localhost:8474');

  console.log('Setting up Toxiproxy proxies...');

  try {
    // Reset any existing state
    await client.reset();
    console.log('  ✓ Reset existing proxies');

    // Create proxy for user-service
    await client.createProxy(
      'user-service-proxy',
      '0.0.0.0:9001',
      'user-service:3001'
    );
    console.log('  ✓ Created user-service-proxy (0.0.0.0:9001 → user-service:3001)');

    // Create proxy for order-service
    await client.createProxy(
      'order-service-proxy',
      '0.0.0.0:9002',
      'order-service:3002'
    );
    console.log('  ✓ Created order-service-proxy (0.0.0.0:9002 → order-service:3002)');

    // Verify proxies are set up
    const proxies = await client.listProxies();
    console.log(`\nProxies configured: ${Object.keys(proxies).length}`);
    for (const [name, proxy] of Object.entries(proxies)) {
      console.log(`  ${name}: ${proxy.listen} → ${proxy.upstream} (enabled: ${proxy.enabled})`);
    }

    console.log('\n✓ Toxiproxy setup complete. Ready for chaos testing.');
  } catch (error) {
    if (error instanceof Error) {
      console.error(`\n✗ Setup failed: ${error.message}`);
      console.error('  Make sure Toxiproxy is running: npm run chaos:up');
    }
    process.exit(1);
  }
}

setupProxies();
