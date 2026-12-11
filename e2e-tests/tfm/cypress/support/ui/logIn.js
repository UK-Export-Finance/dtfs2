import { tfmPages } from '../../e2e/pages';
import { getSsoEmail } from '../utils/sso-helpers';

const TFM_SSO_FF = Cypress.expose('FF_TFM_SSO_ENABLED');
const TFM_SSO_MOCK_URL = Cypress.expose('TFM_SSO_MOCK_URL');

/**
 * Logs the user in using either SSO or standard username/password authentication.
 * @param {*} opts - Options object containing user credentials.
 * @returns {void}
 */
export const login = (opts) => {
  if (TFM_SSO_FF === 'true') {
    const { username } = opts;

    const email = getSsoEmail(username);

    // Establish TFM as Cypress's primary origin before its redirect to the mock.
    cy.visit('/cookies');

    cy.visit('/');

    cy.origin(TFM_SSO_MOCK_URL, { args: { email } }, ({ email: accountEmail }) => {
      cy.contains('a', new RegExp(`^\\s*${Cypress._.escapeRegExp(accountEmail)} \\(`)).click();
    });
  } else {
    const { username, password } = opts;

    tfmPages.landingPage.visit();
    cy.keyboardInput(tfmPages.landingPage.email(), username);
    cy.keyboardInput(tfmPages.landingPage.password(), password);
    cy.clickSubmitButton();
  }
};
