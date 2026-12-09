import { expectLoginRequired, setupReports } from '../../../../support/utils/sso-helpers';
import USERS from '../../../../fixtures/users';
import { tfmPages } from '../../../pages';
import relative from '../../../relativeURL';

describe('SSO sessions', () => {
  setupReports();

  it('should retain the session across navigation and refresh', () => {
    cy.login({ user: USERS.PIM_USER_1 });

    cy.url().should('eq', relative('/deals/0'));

    cy.reload();

    cy.checkUsernameText(USERS.PIM_USER_1);

    cy.visit(relative('/facilities'));

    cy.checkUsernameText(USERS.PIM_USER_1);
  });

  it('should sign out, block protected pages and let a different user sign in', () => {
    cy.login({ user: USERS.PIM_USER_1 });

    cy.url().should('eq', relative('/deals/0'));

    cy.signOut();

    expectLoginRequired('/deals/0');

    cy.login({ user: USERS.PDC_READ });

    cy.url().should('eq', relative('/utilisation-reports'));

    tfmPages.utilisationReportsSummaryPage.pageHeading().should('be.visible');

    cy.checkUsernameText(USERS.PDC_READ);
  });
});
