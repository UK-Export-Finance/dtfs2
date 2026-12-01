# Local Microsoft Entra mock

Local-only SSO for DTFS, adapted from the GIFT Microsoft Entra mock - to ensure
consistency
Do not deploy this service to shared or production environments.

## Start and load mock data

Prerequisites: the normal DTFS local setup, Docker Compose, Node/npm and OpenSSL.
Set `FF_TFM_SSO_ENABLED=true` in `utils/.env`, then run these commands from
the repository root:

```shell
npm ci
npm run load
```

**The loader deletes existing mock data, including TFM users and teams.**
Use it only against your own local development databases.
The loader starts the mock, waits for TFM to be ready and checks that the TFM API
is using the local mock before deleting data.
Normal Portal seeding still runs, followed by TFM teams and SSO users.
No temporary password-based TFM account is needed.
The loader stops the SSO mock on completion or failure, including when startup
fails partway through. It then recreates TFM API and UI with the normal root
environment settings, clearing the cached mock authentication configuration.
Other DTFS services remain running.
Docker commands inherit the shell environment captured before the loader imports
its local configuration. This keeps host-only database settings in `utils/.env`
out of containers; Compose resolves its normal settings from the root `.env`.
This ensures that after running, you can login normally using the Azure localhost
enterprise app for SSO.

After loading, <http://localhost:5003> uses your normal TFM login configuration.
If normal SSO is enabled, valid Microsoft Entra settings and an account are
required; the loader does not change those settings.
For manual mock login instead, run `npm run start-sso-mock` and select a mock
account. No Microsoft account, password or real tenant is needed in this mode.
This manually started mock stays running.
Existing local API keys and database settings are still required.
`TFM_API_URL` in `utils/.env` must point to <http://localhost:5004>.

The Compose override enables SSO only for TFM and supplies dummy Entra settings.
Startup generates a self-signed TLS certificate under the git-ignored
`secrets/sso-mock` directory and trusts it only inside the TFM API container.
It does not disable TLS verification or change your hosts file.
If the certificate expires, remove those two generated certificate files and
run `npm run start-sso-mock` again.

To return to the normal setup:

```shell
npm run stop-sso-mock
```

Set `FF_TFM_SSO_ENABLED=false` in your local TFM and loader environments to
return to password authentication, restart the normal setup above, then rerun
`npm run load`. With the flag disabled, the loader uses its existing non-SSO flow.

`npm run start-sso-mock` remains available to start the mock without loading
data. `npm run load` selects the loading flow using `FF_TFM_SSO_ENABLED`.

## How it works

- Docker resolves `login.microsoftonline.com` to the mock through a network alias.
- TFM API fetches OpenID metadata over HTTPS and uses its existing MSAL code.
- The browser account picker is exposed only on <http://localhost:3011>.
- The mock returns the selected account's ID as the authorization code.
- TFM API exchanges the code for an RS256-signed token containing DTFS claims,
  including `verified_primary_email` and TFM team IDs in `roles`.
- TFM's existing SSO redirect endpoint creates/updates the user and issues its
  normal session JWT. The loader uses this same endpoint to seed each account.

Accounts are shared between the mock and loader in
[`sso-users.js`](../mock-data-loader/tfm/mocks/sso-users.js).
They use unique synthetic email addresses, since legacy password fixtures share
email addresses and cannot be used unchanged for SSO.
Only valid TFM teams are included; legacy `TEAM1`, `TEAM2` and `ESTORE` accounts
are not SSO accounts. Signing keys are generated in memory on startup and are
unrelated to DTFS's application JWT keys.
