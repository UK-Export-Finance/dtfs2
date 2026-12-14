import USERS from '../../../../fixtures/users';
import relative from '../../../relativeURL';

describe('SSO login with the feature flag enabled', () => {
  it('should login successfully with the correct response codes, display the correct username and redirect to the dashboard', () => {
    cy.intercept('POST', '**/auth/sso-redirect').as('ssoRedirect');
    cy.intercept('POST', '**/auth/sso-redirect/form').as('ssoRedirectForm');

    cy.login(USERS.PIM_USER_1);

    cy.wait('@ssoRedirect').its('response.statusCode').should('equal', 200);
    cy.wait('@ssoRedirectForm').its('response.statusCode').should('equal', 302);

    cy.url().should('eq', relative('/deals/0'));

    cy.checkUsernameText(USERS.PIM_USER_1);
  });

  it('should log in again when the same user already has a session', () => {
    cy.login(USERS.PIM_USER_1);
    cy.login(USERS.PIM_USER_1);

    cy.checkUsernameText(USERS.PIM_USER_1);
  });

  it('should switch users when another user already has a session', () => {
    cy.login(USERS.PIM_USER_1);
    cy.login(USERS.UNDERWRITER_1);

    cy.checkUsernameText(USERS.UNDERWRITER_1);
  });
});
