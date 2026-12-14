const { HEADERS, REGEX } = require('@ukef/dtfs2-common');
const { BANK1_CHECKER1_WITH_MOCK_ID } = require('../../../../e2e-fixtures/portal-users.fixture');
const { getSsoEmail } = require('../utils/sso-helpers');

const api = () => {
  const url = `${Cypress.config('tfmApiProtocol')}${Cypress.config('tfmApiHost')}:${Cypress.config('tfmApiPort')}`;
  return url;
};

const headers = {
  'x-api-key': Cypress.config('apiKey'),
  [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
};

module.exports.submitDeal = (dealId, dealType, token) =>
  cy
    .request({
      url: `${api()}/v1/deals/submit`,
      method: 'PUT',
      body: { dealId, dealType, checker: BANK1_CHECKER1_WITH_MOCK_ID },
      headers: {
        ...headers,
        ...(token ? { Authorization: token } : {}),
      },
    })
    .then((resp) => {
      expect(resp.status).to.equal(200);
      return resp.body;
    });

module.exports.getUser = (username, token) =>
  cy
    .request({
      url: `${api()}/v1/users/${username}`,
      method: 'GET',
      headers: {
        ...headers,
        Authorization: token,
      },
    })
    .then((resp) => {
      expect(resp.status).to.equal(200);
      return resp.body.user;
    });

module.exports.login = (username, password) =>
  cy
    .request({
      url: `${api()}/v1/login`,
      method: 'POST',
      body: { username, password },
      headers,
    })
    .then((resp) => {
      expect(resp.status).to.equal(200);

      return resp.body.token;
    });

module.exports.loginWithSso = (username) =>
  cy
    .request({
      url: `${api()}/v1/sso/authenticate`,
      method: 'GET',
      body: { successRedirect: '/' },
      headers,
    })
    .then(({ body: { authCodeUrl, authCodeUrlRequest } }) =>
      cy.request(authCodeUrl).then(({ body }) => {
        const document = new DOMParser().parseFromString(body, 'text/html');
        const pattern = REGEX.SSO_ACCOUNT_PICKER_EMAIL(getSsoEmail(username));
        const account = [...document.querySelectorAll('a')].find((link) => pattern.test(link.textContent));

        expect(Boolean(account), `SSO account for ${username}`).to.equal(true);

        return cy.request(new URL(account.getAttribute('href'), authCodeUrl).href).then(({ body: formHtml }) => {
          const form = new DOMParser().parseFromString(formHtml, 'text/html');
          const code = form.querySelector('input[name="code"]')?.value;
          const state = form.querySelector('input[name="state"]')?.value;

          expect(code, 'SSO authorization code').to.be.a('string').and.not.be.empty;
          expect(state, 'SSO authorization state').to.be.a('string').and.not.be.empty;

          return cy
            .request({
              url: `${api()}/v1/sso/redirect`,
              method: 'POST',
              headers,
              body: {
                authCodeResponse: { code, state },
                originalAuthCodeUrlRequest: authCodeUrlRequest,
                auditDetails: { userType: 'system' },
              },
            })
            .then((response) => response.body.token);
        });
      }),
    );
