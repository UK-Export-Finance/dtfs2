const { REGEX } = require('@ukef/dtfs2-common');
const MOCK_USERS = require('../../../../../../../../e2e-fixtures');

const { BANK1_MAKER1 } = MOCK_USERS;
const { commonBeforeEach } = require('../access-code-form.shared-test');
const { temporarilySuspendedAccessCode } = require('../../../../../pages');

context('2FA Page - Temporarily suspended account', () => {
  beforeEach(() => {
    commonBeforeEach(BANK1_MAKER1, { login: false });
    /**
     * initializing the OTP send count to 3 so in the below tests when the user logs in and an OTP is sent, the count
     * becomes 4 and attemptsLeft becomes -1, which allows us to land on the temporarily-suspended-access-code
     * page and test its page elements.
     */
    cy.overridePortalUserSignInOTPSendCount({ username: BANK1_MAKER1.username, count: 3 });
  });

  it('should render account suspended page when visited without partial auth', () => {
    cy.clearCookies();
    cy.clearLocalStorage();

    temporarilySuspendedAccessCode.visit();

    cy.assertText(temporarilySuspendedAccessCode.heading(), 'This account has been temporarily suspended');
  });

  it('should render temporarily suspended page with heading and message', () => {
    cy.enterUsernameAndPassword(BANK1_MAKER1);

    cy.assertText(temporarilySuspendedAccessCode.heading(), 'This account has been temporarily suspended');
    cy.assertText(
      temporarilySuspendedAccessCode.message(),
      'This can happen if there are too many failed attempts to login or sign in link requests. Check your email for details on how to regain access.',
    );
  });

  it('should render contact us section', () => {
    cy.enterUsernameAndPassword(BANK1_MAKER1);

    temporarilySuspendedAccessCode.contactUsEmail().should('have.attr', 'href').and('match', REGEX.MAILTO_PREFIX);

    cy.assertText(temporarilySuspendedAccessCode.contactUsTimeframe(), 'Monday to Friday, 9am to 5pm (excluding public holidays)');
  });
});
