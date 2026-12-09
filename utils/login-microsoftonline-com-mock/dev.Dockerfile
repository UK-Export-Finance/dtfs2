FROM node:24.22.1-alpine3.24

# Use the monorepo lockfile while installing only the mock workspace's runtime dependencies.
WORKDIR /app
COPY package.json package-lock.json ./
COPY libs/common/package.json ./libs/common/package.json
COPY utils/login-microsoftonline-com-mock/package.json ./utils/login-microsoftonline-com-mock/package.json
RUN npm ci --omit=dev --ignore-scripts --workspace=utils/login-microsoftonline-com-mock

COPY utils/login-microsoftonline-com-mock ./utils/login-microsoftonline-com-mock
COPY libs/common ./libs/common
# Share account identities with the loader without copying its database tooling.
COPY utils/mock-data-loader/tfm/mocks/sso-users.js ./utils/mock-data-loader/tfm/mocks/sso-users.js

WORKDIR /app/utils/login-microsoftonline-com-mock
EXPOSE 443 3011
CMD ["npm", "start"]
