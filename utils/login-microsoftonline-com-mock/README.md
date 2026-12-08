# Local Microsoft Entra mock

Local-only SSO for DTFS, adapted from the GIFT Microsoft Entra mock - to ensure
consistency
Do not deploy this service to shared or production environments.

## Load mock data without starting the mock

Prerequisites: the normal DTFS local setup with its services already running.
Set `FF_TFM_SSO_ENABLED=true` in `utils/.env`, then run these commands from
the repository root:

```shell
npm ci
npm run load
```

**The loader deletes existing mock data, including TFM users and teams.**
Use it only against your own local development databases.
Normal Portal seeding still runs, followed by TFM teams and SSO-ready users.
The loader validates the shared account fixtures with the same schema used by
normal SSO, then inserts them directly into MongoDB with active status and
system audit records. It does not create login sessions or tokens.
No temporary password-based TFM account or mock authentication exchange is needed.
The loader does not build, start, stop or restart any containers, or modify
the running TFM configuration.

After loading, <http://localhost:5003> uses your normal TFM login configuration.
If normal SSO is enabled, valid Microsoft Entra settings and an account are
required; the loader does not change those settings.
Existing local API keys and database settings are still required.

## Manual mock login

The standalone mock is optional and is not used by the data loader.
It requires Docker Compose and OpenSSL.
Set `TFM_SSO_MOCK_URL`, `ENTRA_ID_CLOUD_INSTANCE` and `ENTRA_ID_REDIRECT_URL`
in the root `.env` (see `.env.sample`). The cloud instance must match the mock's
Docker network alias and TLS certificate hostname. Readiness checks use the
ports published by Docker Compose.
Run `npm run start-sso-mock`, open <http://localhost:5003> and select a mock
account. No Microsoft account, password or real tenant is needed in this mode.
This manually started mock stays running.

The Compose override enables SSO only for TFM and supplies dummy Entra credentials.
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
  normal session JWT. The data loader seeds account records directly instead.

Accounts are shared between the mock and loader in
[`sso-users.js`](../mock-data-loader/tfm/mocks/sso-users.js).
They use unique synthetic email addresses, since legacy password fixtures share
email addresses and cannot be used unchanged for SSO.
Only valid TFM teams are included; legacy `TEAM1`, `TEAM2` and `ESTORE` accounts
are not SSO accounts. Signing keys are generated in memory on startup and are
unrelated to DTFS's application JWT keys.
