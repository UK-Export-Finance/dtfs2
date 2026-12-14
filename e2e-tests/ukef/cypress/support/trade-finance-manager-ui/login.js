const { REGEX } = require('@ukef/dtfs2-common');
const { getSsoEmail } = require('../utils/sso-helpers');
const { tfmPages } = require('../../../../tfm/cypress/e2e/pages');

const TFM_SSO_FF = Cypress.expose('FF_TFM_SSO_ENABLED');
const TFM_SSO_MOCK_URL = Cypress.expose('TFM_SSO_MOCK_URL');

module.exports = (opts) => {
  if (TFM_SSO_FF === 'true') {
    const { username } = opts;

    const email = getSsoEmail(username);

    // Establish TFM as Cypress's primary origin before its redirect to the mock.
    cy.visit('/cookies');

    cy.visit('/');

    cy.origin(TFM_SSO_MOCK_URL, { args: { accountPattern: REGEX.SSO_ACCOUNT_PICKER_EMAIL(email) } }, ({ accountPattern }) => {
      cy.contains('a', accountPattern).click();
    });
  } else {
    const { username, password } = opts;

    cy.keyboardInput(tfmPages.landingPage.email(), username);
    cy.keyboardInput(tfmPages.landingPage.password(), password);

    cy.clickSubmitButton();
  }
};
