# GHA - CI/CD Pipeline 🚀

This information provides an overview of the CI/CD pipeline structure, naming
conventions, workflow triggers, and secrets management practices in place for
the deployment of services in different environments. 🛠️🔒🌐

## Subscriptions 📑

There are two subscriptions, to manage costs:

- Dev/Test 🧪
- Prod 🌐

There are three environments, in order of pipeline deployment and testing:

- Dev - QA (P2V2) 🛠️
- Staging - UAT + Pen tests (P3V2) 🛡️
- Prod - Live (P3V2) 🚀

Workflows for each environment are triggered when the corresponding branch is
updated. For the `dev` environment, this happens on an update of `dev`, after
tests have passed. Environment workflows ensure we've got the right
infrastructure set up and correctly configured, plus any environment variables
and secrets set as needed.

## Naming Conventions 🏷️

In general, naming conventions are: `tfs-environment-component` (in order of
magnitude, so "service, environment, component"). That means a list of things
will sort alphabetically into blocks of items that work together (e.g., all
items that are part of a given environment).

A couple of places this works are:

- GitHub secrets: you can scroll through the list and find out what secrets are
  set for a given environment.
- Azure App Services: you can see the environments as blocks in the list and
  find the services deployed in a given environment.

## Pipeline Overview 📊

At a high-level, the pipeline works by building Docker container images
(repositories) with various tags associated with them (artefacts), which are
then saved under specific ACR (Azure Container Registry) accounts, i.e.,
`tfsdev`, `tfsstaging`, and `tfsprod`.

1. Code is pushed to the `main` branch.
2. Infrastructure is set up (if any changes) `_infrastructure`, container images
   are built, pushed, and deployed `_deployment` with correct tags (artefacts).
3. Merging to the `infrastructure` branch triggers a refresh of supporting
   infrastructure (Service Plan, ACR) when a file change is detected in the
   `infrastructure.yml` file.

## Deployment 🚚

Deployments are initiated by a `push` to the respective branch i.e. `dev`,
`staging` and `prod`. When `main` is merged to either of the above deployment
branch this will trigger the respective GitHub Action (GHA) YML pipeline.

## Shared test images

This is to speed up the test run. Each matrix builds docker, wastes minutes
and time doing this. By building once and pulling, it would speed up the test
runs and save GHA minutes.
The [test workflow](./test.yml) builds each test-stack image once, in parallel,
and publishes it to `ghcr.io/uk-export-finance/dtfs2-ci/<service>`. API and E2E
matrix jobs pull these images instead of rebuilding the stack. Unit tests and
Webpack builds do not wait for the images. ACBS has a separate cached build
check because the test stack does not start it.

Tags contain the checked-out commit SHA and workflow run ID. They remain stable
when rerunning failed jobs so those jobs can reuse images from the same run.
Feature flags, maintenance settings, health checks, migrations and data loading
remain specific to each test job.

Docker-based matrices have no additional per-matrix concurrency cap; jobs run
as runner capacity and GitHub account concurrency limits allow. Each runner
downloads one image at a time to reduce GHCR request bursts and reuses images
already downloaded if a pull needs retrying. Failed pulls are retried up to five
total attempts, with exponential delays starting at 15 seconds and a random
0-9 second offset to avoid runners retrying simultaneously. Containers start
only after all images have been downloaded successfully.

The [CI Compose override](../../docker-compose.ci.yml) is selected only by the
[container startup action](../actions/pull-and-start-container-registry-images/action.yml).
Local development, deployment workflows and production Dockerfiles are unchanged.

MongoDB uses a [test-only Dockerfile](../docker/mongodb/Dockerfile), with the
same MongoDB version and authenticated startup command as the existing image.
It declares no credential build arguments or environment variables. The CI
override also clears the inherited MongoDB build-argument values. Credentials
are supplied through the existing Compose runtime environment, not baked into
published images or build caches.

### GitHub configuration

1. An organisation owner must allow private package creation in the
   organisation's package settings.
2. The workflow uses the automatic `GITHUB_TOKEN`: only the image-publishing
   job requests `packages: write`; test jobs use `packages: read`. No PAT,
   additional repository secret or Azure configuration is required.
3. Newly created GHCR packages are private by default. Keep them private and
   confirm each package is linked to this repository. Images include the
   `org.opencontainers.image.source` label to establish that link.
4. If package permissions are not inherited from the repository, grant
   `UK-Export-Finance/dtfs2` access under each package's **Manage Actions access**
   settings. Publishing needs write access and test jobs need read access.
5. Arrange cleanup of old test-image versions in GHCR and monitor package
   storage/transfer usage. Retain images for workflow runs that may be rerun;
   deleting them prevents rerunning individual failed jobs.
6. If branch protection explicitly requires the previous per-webapp `Build`
   matrix checks, replace those requirements with the corresponding
   `Test image - <service>` checks and the remaining ACBS build check.
7. If the organisation restricts allowed actions, allow
   `docker/setup-buildx-action`, `docker/login-action` and
   `docker/build-push-action`.

The first run populates the service-specific BuildKit caches. Subsequent runs
reuse them. Registry authentication, publishing or pulling errors fail the
workflow rather than silently testing another image.

The workflow supports branches in this repository only. Each Docker-based test
job downloads the images built earlier in the workflow and starts its own test
containers without rebuilding. There is no alternative image-build path in
test jobs. Fork pull requests are excluded at the workflow's setup gate.

## Secrets 🔒

To add a new secret, set it in GitHub Secrets (under repository settings), then
add it to each of the environment workflows. To manage secrets across multiple
environments, an automation script has been created under `/secrets/GitHub`.

## Using AZ Command-Line Locally 🖥️

To run Azure CLI commands locally, you'll need to install the `az` CLI.
Additionally, you'll need:

- The Front Door extension: `az extension add --name front-door`

---
