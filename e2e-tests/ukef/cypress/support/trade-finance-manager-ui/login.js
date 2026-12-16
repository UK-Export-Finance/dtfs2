import { REGEX } from '@ukef/dtfs2-common';
import { getSsoEmail } from '../../../../support/get-sso-email';
import { tfmPages } from '../../../../tfm/cypress/e2e/pages';
import { TFM_URL } from '../../../../e2e-fixtures';

const TFM_SSO_FF = Cypress.expose('FF_TFM_SSO_ENABLED');
const TFM_SSO_MOCK_URL = Cypress.expose('TFM_SSO_MOCK_URL');

/**
 * Logs the user in using either SSO or standard username/password authentication.
 * @param {*} opts - Options object containing user credentials.
 * @returns {void}
 */
export const tfmLogin = (opts) => {
  if (TFM_SSO_FF === 'true') {
    const { username } = opts;

    const email = getSsoEmail(username);

    // End any existing session so the requested user reaches the SSO picker.
    cy.request({ url: `${TFM_URL}/logout`, followRedirect: false });

    // Establish TFM as Cypress's primary origin before its redirect to the mock.
    cy.visit(`${TFM_URL}/cookies`);

    cy.visit(TFM_URL);

    cy.origin(TFM_SSO_MOCK_URL, { args: { accountPattern: REGEX.SSO_ACCOUNT_PICKER_EMAIL(email) } }, ({ accountPattern }) => {
      cy.contains('a', accountPattern).click();
    });
  } else {
    const { username, password } = opts;

    cy.visitTfmLandingPage();
    cy.keyboardInput(tfmPages.landingPage.email(), username);
    cy.keyboardInput(tfmPages.landingPage.password(), password);
    cy.clickSubmitButton();
  }
};
