/**
 * Manages the local SSO mock from the repository root.
 * Run via `npm run start-sso-mock` or `npm run stop-sso-mock`.
 * Docker Compose, OpenSSL and the root workspace dependencies are required.
 */
const { execFileSync } = require('node:child_process');

const baseCompose = ['compose', '-f', 'docker-compose.yml'];

const mockCompose = [...baseCompose, '-f', 'docker-compose.sso-mock.yml'];

const tfmServices = ['trade-finance-manager-api', 'trade-finance-manager-ui'];

const startHealthchecks = {
  'login-microsoftonline-com-mock': '/health',
  'portal-api': '/healthcheck',
  'external-api': '/healthcheck',
  'trade-finance-manager-ui': '/healthcheck',
  'trade-finance-manager-api': '/healthcheck',
  'dtfs-central-api': '/healthcheck',
};

const stopHealthchecks = {
  'trade-finance-manager-ui': '/healthcheck',
  'trade-finance-manager-api': '/healthcheck',
};

/**
 * Builds wait-on HTTP resources from Compose's published ports. For services
 * with multiple ports, PORT selects the container's HTTP port; a service
 * without PORT must have exactly one published port mapping.
 *
 * @param {object} services - Services from the resolved Compose configuration.
 * @param {Record<string, string>} healthchecks - Service names and health-check paths.
 * @returns {string[]} Host-side wait-on resources.
 * @throws If a service or its published HTTP port cannot be determined.
 */
const healthcheckResources = (services, healthchecks) =>
  Object.entries(healthchecks).map(([name, path]) => {
    const service = services[name];

    if (!service) {
      throw new Error(`Missing Compose service: ${name}`);
    }

    const ports = service.ports ?? [];
    const port = service.environment?.PORT ? ports.find(({ target }) => String(target) === String(service.environment.PORT)) : ports.length === 1 && ports[0];

    if (!port?.published) {
      throw new Error(`Cannot determine published HTTP port for ${name}`);
    }

    return `http-get://localhost:${port.published}${path}`;
  });

/**
 * Starts the mock and TFM with the SSO override, or stops the mock and
 * recreates TFM with the base configuration. Start requires TFM_SSO_MOCK_URL,
 * ENTRA_ID_CLOUD_INSTANCE and ENTRA_ID_REDIRECT_URL in the environment or root
 * .env file. Both actions wait up to three minutes for their health checks.
 *
 * @param {'start' | 'stop'} action - The operation to perform.
 * @param {Function} [run=execFileSync] - Synchronous command runner, replaceable in tests.
 * @throws If configuration is invalid, a command fails or readiness times out.
 */
const manage = (action, run = execFileSync) => {
  if (action !== 'start' && action !== 'stop') {
    throw new Error('Expected start or stop');
  }

  // Determine which Docker Compose configuration to use based on the action.
  const compose = action === 'start' ? mockCompose : baseCompose;
  // Parse the resolved Compose configuration to extract service details.
  const config = JSON.parse(run('docker', [...compose, 'config', '--format', 'json'], { encoding: 'utf8' }));
  // Extract the health check resources for the relevant services based on the action.
  const resources = healthcheckResources(config.services, action === 'start' ? startHealthchecks : stopHealthchecks);

  // Ensure that the required environment variables are set for the SSO mock when starting.
  if (action === 'start') {
    const environment = config.services['login-microsoftonline-com-mock'].environment;
    for (const name of ['TFM_SSO_MOCK_URL', 'ENTRA_ID_CLOUD_INSTANCE', 'ENTRA_ID_REDIRECT_URL']) {
      if (!environment?.[name]) {
        throw new Error(`Set ${name} in the root .env file or environment`);
      }
    }

    // Run the setup script for the SSO mock, build the mock image, and start the mock along with TFM services.
    run('npm', ['run', 'setup', '--workspace', 'login-microsoftonline-com-mock'], { stdio: 'inherit' });
    run('docker', [...mockCompose, 'build', 'login-microsoftonline-com-mock'], { stdio: 'inherit' });
    run('docker', [...mockCompose, 'up', '--detach', 'login-microsoftonline-com-mock', ...tfmServices], { stdio: 'inherit' });
  } else {
    // Stop the SSO mock and recreate TFM services with the base configuration.
    run('docker', [...mockCompose, 'stop', 'login-microsoftonline-com-mock'], { stdio: 'inherit' });
    run('docker', [...baseCompose, 'up', '--detach', '--no-deps', '--force-recreate', ...tfmServices], { stdio: 'inherit' });
  }

  // Wait for the health check resources to become available before completing the action.
  run('wait-on', ['--timeout', '180000', ...resources], { stdio: 'inherit' });
};

// If this script is executed directly, invoke the manage function with the provided action.
if (require.main === module) {
  try {
    manage(process.argv[2]);
  } catch (error) {
    console.error('Failed to manage the SSO mock: %o', error);
    process.exitCode = 1;
  }
}

module.exports = { manage };
