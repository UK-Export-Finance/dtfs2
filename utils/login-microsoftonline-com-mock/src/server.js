/**
 * Serves the local Entra mock over HTTP for the browser and HTTPS for Docker
 * clients. Importing the module exposes the Express app without opening ports;
 * running it directly loads the generated TLS certificate and starts listeners.
 */
const express = require('express');
const https = require('node:https');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { tenantId, certificateDirectory } = require('./config');
const { oauth2AuthorizeHandler } = require('./routes/oauth2-authorize');
const { loginRedirectFormHandler } = require('./routes/login-redirect-form');
const { discoveryKeysHandler } = require('./routes/discovery-keys');
const { openidConfigurationHandler } = require('./routes/openid-configuration');
const { oauth2TokenHandler } = require('./routes/oauth2-token');

const app = express();
app.use(express.urlencoded({ extended: false }));

app.get('/health', (_req, res) => res.sendStatus(200));

app.get(`/${tenantId}/oauth2/v2.0/authorize`, oauth2AuthorizeHandler);

app.get('/login-redirect-form', loginRedirectFormHandler);

app.get(`/${tenantId}/discovery/v2.0/keys`, discoveryKeysHandler);
app.get(`/${tenantId}/v2.0/.well-known/openid-configuration`, openidConfigurationHandler);
app.post(`/${tenantId}/oauth2/v2.0/token`, oauth2TokenHandler);

app.use((req, res) => {
  console.error('404 %s %s', req.method, req.originalUrl);
  res.sendStatus(404);
});

if (require.main === module) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The SSO mock must not run in production');
  }

  const key = fs.readFileSync(path.join(certificateDirectory, 'tls.key'));
  const cert = fs.readFileSync(path.join(certificateDirectory, 'tls.crt'));

  http.createServer(app).listen(3011, () => console.info('DTFS SSO mock: http://localhost:3011'));

  https.createServer({ key, cert }, app).listen(443, () => console.info('DTFS SSO mock: HTTPS listening on port 443'));
}

module.exports = { app };
