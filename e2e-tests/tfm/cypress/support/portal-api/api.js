const { HEADERS } = require('@ukef/dtfs2-common');
const { PORTAL_2FA_ACCESS_CODE } = require('../../../../../e2e-fixtures/portal-users.fixture');

const api = () => {
  const url = `${Cypress.config('dealApiProtocol')}${Cypress.config('dealApiHost')}:${Cypress.config('dealApiPort')}`;
  return url;
};

const headers = {
  'x-api-key': Cypress.config('apiKey'),
  [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
};

const completeLoginWithOTP = ({ partialAuthToken, username, userId }) =>
  cy
    .task('overridePortalUserSignInOTPWithValidTokenByUsername', { username })
    .then(() =>
      cy.request({
        url: `${api()}/v1/users/${userId}/sign-in-otp/${PORTAL_2FA_ACCESS_CODE}/login`,
        method: 'POST',
        headers: {
          ...headers,
          Authorization: partialAuthToken,
        },
      }),
    )
    .then((loginResponse) => {
      expect(loginResponse.status).to.equal(200);
      return loginResponse.body.token;
    });

module.exports.logIn = (opts) => {
  const { username, password } = opts;
  return cy
    .task('resetPortalUserStatusAndNumberOfSignInOTPs', username)
    .then(() =>
      cy.request({
        url: `${api()}/v1/login`,
        method: 'POST',
        body: { username, password },
        headers,
      }),
    )
    .then((loginResponse) => {
      expect(loginResponse.status).to.equal(200);
      return completeLoginWithOTP({
        partialAuthToken: loginResponse.body.token,
        username,
        userId: loginResponse.body.user.userId,
      });
    });
};

module.exports.deleteDeal = (token, dealId) =>
  cy.request({
    url: `${api()}/v1/deals/${dealId}`,
    method: 'DELETE',
    headers: {
      [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
      Authorization: token,
    },
    failOnStatusCode: false,
  });

module.exports.insertDeal = (deal, token) =>
  cy
    .request({
      url: `${api()}/v1/deals`,
      method: 'POST',
      body: deal,
      headers: {
        [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
        Authorization: token,
      },
    })
    .then((resp) => {
      expect(resp.status).to.equal(200);
      return resp.body;
    });

module.exports.insertGefDeal = (deal, userDetails, token) =>
  cy
    .request({
      url: `${api()}/v1/gef/application`,
      method: 'POST',
      body: deal,
      user: userDetails,
      headers: {
        [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
        Authorization: token,
      },
    })
    .then((resp) => {
      expect(resp.status).to.equal(201);
      return resp.body;
    });

module.exports.updateGefDeal = (dealId, update, token) =>
  cy
    .request({
      url: `${api()}/v1/gef/application/${dealId}`,
      method: 'PUT',
      body: update,
      headers: {
        [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
        Authorization: token,
      },
    })
    .then((resp) => {
      expect(resp.status).to.equal(200);
      return resp.body;
    });

module.exports.getDeal = (dealId, token) =>
  cy
    .request({
      url: `${api()}/v1/deals/${dealId}`,
      method: 'GET',
      headers: {
        [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
        Authorization: token,
      },
    })
    .then((resp) => resp.body);

module.exports.getGefDeal = (dealId, token) =>
  cy
    .request({
      url: `${api()}/v1/gef/application/${dealId}`,
      method: 'GET',
      headers: {
        [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
        Authorization: token,
      },
    })
    .then((resp) => resp.body);

module.exports.createFacilities = (dealId, facilities, user, token) =>
  cy
    .request({
      url: `${api()}/v1/deals/${dealId}/multiple-facilities`,
      method: 'POST',
      body: {
        facilities,
        dealId,
        user,
      },
      headers: {
        [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
        Authorization: token,
      },
    })
    .then((resp) => {
      expect(resp.status).to.equal(200);
      return resp.body;
    });

module.exports.createGefFacilities = (dealId, facility, type, user, token) =>
  cy
    .request({
      url: `${api()}/v1/gef/facilities`,
      method: 'POST',
      body: {
        facility,
        dealId,
        user,
        type,
      },
      headers: {
        [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
        Authorization: token,
      },
    })
    .then((resp) => {
      expect(resp.status).to.equal(201);
      return resp.body;
    });

module.exports.updateGefFacilities = (facilityId, facility, token) =>
  cy
    .request({
      url: `${api()}/v1/gef/facilities/${facilityId}`,
      method: 'PUT',
      body: facility,
      headers: {
        [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
        Authorization: token,
      },
    })
    .then((resp) => {
      expect(resp.status).to.equal(200);
      return resp.body;
    });

module.exports.listAllDeals = (token) =>
  cy
    .request({
      url: `${api()}/v1/deals`,
      method: 'GET',
      headers: {
        [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
        Authorization: token,
      },
    })
    .then((resp) => {
      expect(resp.status).to.equal(200);
      return resp.body.deals;
    });
