/**
 * Creates the git-ignored TLS certificate/key pair used by the mock's HTTPS
 * listener. Existing files are reused; if either is missing, OpenSSL generates
 * a new self-signed pair valid for login.microsoftonline.com for one year.
 * File-system and OpenSSL failures terminate setup rather than starting without TLS.
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { certificateDirectory } = require('./config');

fs.mkdirSync(certificateDirectory, { recursive: true });

if (!fs.existsSync(path.join(certificateDirectory, 'tls.crt')) || !fs.existsSync(path.join(certificateDirectory, 'tls.key'))) {
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-keyout',
      path.join(certificateDirectory, 'tls.key'),
      '-out',
      path.join(certificateDirectory, 'tls.crt'),
      '-days',
      '365',
      '-subj',
      '/CN=login.microsoftonline.com',
      '-addext',
      'subjectAltName=DNS:login.microsoftonline.com',
    ],
    { stdio: 'inherit' },
  );
}

console.info('Local SSO mock certificate ready in %s', certificateDirectory);
