const { generateKeyPairSync } = require('node:crypto');
const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config();

const { TFM_SSO_MOCK_URL, ENTRA_ID_REDIRECT_URL, ENTRA_ID_CLOUD_INSTANCE } = process.env;

/**
 * Local mock identities, endpoints and certificate location. The tenant/client
 * IDs must match the mock Compose override; these are not real Entra credentials.
 */
const tenantId = '00000000-0000-4000-8000-000000000001';
const clientId = '00000000-0000-4000-8000-000000000002';

const cloudInstance = ENTRA_ID_CLOUD_INSTANCE;
// browser URL for the local SSO mock web interface
const browserUrl = TFM_SSO_MOCK_URL;
const redirectUri = ENTRA_ID_REDIRECT_URL;

const certificateDirectory = path.resolve(__dirname, '../../..', 'secrets/sso-mock');
// Token signing keys are shared by handlers in this process and replaced on restart.
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });

module.exports = { tenantId, clientId, cloudInstance, browserUrl, redirectUri, certificateDirectory, privateKey, publicKey };
