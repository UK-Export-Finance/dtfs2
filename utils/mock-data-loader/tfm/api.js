const axios = require('axios');
const path = require('path');
const { HEADERS } = require('@ukef/dtfs2-common');
const { generateSystemAuditDetails } = require('@ukef/dtfs2-common/change-stream');
const { mockDataLoaderTfmAuditDetails } = require('../constants/mockDataLoaderAuditDetails');
const ApiError = require('../errors/api.error');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const { TFM_API_URL, TFM_API_KEY, DTFS_CENTRAL_API_URL, DTFS_CENTRAL_API_KEY } = process.env;

/**
 * Requests TFM's SSO authorization URL and original MSAL request, including the
 * generated state. The API requires successRedirect in the GET request body.
 *
 * @returns {Promise<import('@ukef/dtfs2-common').GetAuthCodeUrlResponse>} Authorization details.
 */
const getSsoAuthCodeUrl = async () => {
  const response = await axios.get(`${TFM_API_URL}/v1/sso/authenticate`, {
    headers: { 'x-api-key': TFM_API_KEY },
    data: { successRedirect: '/' },
  });

  return response.data;
};

/**
 * Seeds a mock user through TFM's existing SSO redirect endpoint rather than
 * bypassing its user-upsert logic. The account ID is the mock authorisation code;
 * the API-generated request/state and system audit details accompany the exchange.
 *
 * @param {object} user - An account from the shared SSO fixtures.
 * @param {string} user.id - Mock identity accepted by the token endpoint.
 * @returns {Promise<import('@ukef/dtfs2-common').HandleSsoRedirectFormResponse>} User and session-token details.
 */
const createSsoUser = async (user) => {
  const headers = { 'x-api-key': TFM_API_KEY };
  const { authCodeUrlRequest } = await getSsoAuthCodeUrl();
  const response = await axios.post(
    `${TFM_API_URL}/v1/sso/redirect`,
    {
      authCodeResponse: { code: user.id, state: authCodeUrlRequest.state },
      originalAuthCodeUrlRequest: authCodeUrlRequest,
      auditDetails: generateSystemAuditDetails(),
    },
    { headers },
  );

  return response.data;
};

const createTeam = async (team) => {
  const response = await axios({
    method: 'post',
    headers: {
      [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
      Accepts: 'application/json',
      'x-api-key': DTFS_CENTRAL_API_KEY,
    },
    url: `${DTFS_CENTRAL_API_URL}/v1/tfm/teams`,
    data: { team, auditDetails: mockDataLoaderTfmAuditDetails },
  }).catch((error) => {
    throw new ApiError({ cause: error });
  });

  return response.data;
};

const listTeams = async () => {
  const response = await axios({
    method: 'get',
    headers: {
      [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
      Accepts: 'application/json',
      'x-api-key': DTFS_CENTRAL_API_KEY,
    },
    url: `${DTFS_CENTRAL_API_URL}/v1/tfm/teams`,
  }).catch((error) => {
    throw new ApiError({ cause: error });
  });

  return response.data.teams;
};

const deleteTeam = async (team) => {
  const response = await axios({
    method: 'delete',
    headers: {
      [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
      Accepts: 'application/json',
      'x-api-key': DTFS_CENTRAL_API_KEY,
    },
    url: `${DTFS_CENTRAL_API_URL}/v1/tfm/teams/${team.id}`,
    data: {
      auditDetails: mockDataLoaderTfmAuditDetails,
    },
  }).catch((error) => {
    throw new ApiError({ cause: error });
  });

  return response.data;
};

const createTfmUser = async (user, token) => {
  const response = await axios({
    method: 'post',
    headers: {
      [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
      Accepts: 'application/json',
      Authorization: token,
      'x-api-key': TFM_API_KEY,
    },
    url: `${TFM_API_URL}/v1/users`,
    data: user,
  }).catch((error) => {
    throw new ApiError({ cause: error });
  });

  return response.data;
};

const listUsers = async () => {
  const response = await axios({
    method: 'get',
    headers: {
      [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
      Accepts: 'application/json',
      'x-api-key': DTFS_CENTRAL_API_KEY,
    },
    url: `${DTFS_CENTRAL_API_URL}/v1/tfm/users`,
  }).catch((error) => {
    throw new ApiError({ cause: error });
  });

  return response.data.users;
};

const deleteUser = async (user) => {
  const response = await axios({
    method: 'delete',
    headers: {
      [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
      Accepts: 'application/json',
      'x-api-key': DTFS_CENTRAL_API_KEY,
    },
    url: `${DTFS_CENTRAL_API_URL}/v1/tfm/users/${user.username}`,
    data: {
      auditDetails: mockDataLoaderTfmAuditDetails,
    },
  }).catch((error) => {
    throw new ApiError({ cause: error });
  });

  return response.data;
};

const listDeals = async () => {
  const response = await axios({
    method: 'get',
    headers: {
      [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
      Accepts: 'application/json',
      'x-api-key': DTFS_CENTRAL_API_KEY,
    },
    url: `${DTFS_CENTRAL_API_URL}/v1/tfm/deals`,
  }).catch((error) => {
    throw new ApiError({ cause: error });
  });

  return response.data.deals;
};

const deleteDeal = async (deal) => {
  const response = await axios({
    method: 'delete',
    headers: {
      [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
      Accepts: 'application/json',
      'x-api-key': DTFS_CENTRAL_API_KEY,
    },
    url: `${DTFS_CENTRAL_API_URL}/v1/tfm/deals/${deal._id}`,
    data: { auditDetails: mockDataLoaderTfmAuditDetails },
  }).catch((error) => {
    throw new ApiError({ cause: error });
  });

  return response && response.data;
};

module.exports = {
  getSsoAuthCodeUrl,
  createSsoUser,
  createTeam,
  deleteTeam,
  deleteUser,
  listTeams,
  listUsers,
  listDeals,
  deleteDeal,
  createTfmUser,
};
