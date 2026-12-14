const { checkYourEmailAccessCode, newAccessCode, resendAnotherAccessCode, temporarilySuspendedAccessCode } = require('../../pages');
const relative = require('../../relativeURL');
const { BANK1_MAKER1 } = require('../../../../../e2e-fixtures');

context('Resending access codes', () => {
  beforeEach(() => {
    cy.resetPortalUserStatusAndNumberOfSignInOTPs(BANK1_MAKER1.username);
  });

  it('redirects to login when the access code page is visited without a session', () => {
    checkYourEmailAccessCode.visit();
    cy.url().should('eq', relative('/login'));
  });

  it('preserves the remaining attempts when each access code page is revisited', () => {
    cy.enterUsernameAndPassword(BANK1_MAKER1);
    cy.url().should('eq', relative('/login/check-your-email-access-code'));
    cy.assertText(checkYourEmailAccessCode.attemptsInfo(), 'You have 2 attempts remaining.');
    checkYourEmailAccessCode.visit();
    cy.assertText(checkYourEmailAccessCode.attemptsInfo(), 'You have 2 attempts remaining.');

    checkYourEmailAccessCode.requestCodeLink().click();
    cy.url().should('eq', relative('/login/new-access-code'));
    cy.assertText(newAccessCode.attemptsInfo(), 'You have 1 attempts remaining.');
    newAccessCode.visit();
    cy.assertText(newAccessCode.attemptsInfo(), 'You have 1 attempts remaining.');

    newAccessCode.requestCodeLink().click();
    cy.url().should('eq', relative('/login/resend-another-access-code'));
    cy.assertText(resendAnotherAccessCode.attemptsInfo(), 'You have 0 attempts remaining.');
    resendAnotherAccessCode.visit();
    cy.assertText(resendAnotherAccessCode.attemptsInfo(), 'You have 0 attempts remaining.');
    resendAnotherAccessCode.requestCodeLink().should('not.exist');
    resendAnotherAccessCode.description().should('contain', BANK1_MAKER1.email);
  });

  it('suspends the account when another code is requested after all attempts are used', () => {
    cy.goToSuspendedPage(BANK1_MAKER1);
    temporarilySuspendedAccessCode.heading().should('contain', 'This account has been temporarily suspended');

    cy.enterUsernameAndPassword(BANK1_MAKER1);
    cy.url().should('eq', relative('/login/temporarily-suspended-access-code'));
    temporarilySuspendedAccessCode.heading().should('contain', 'This account has been temporarily suspended');
  });
});
