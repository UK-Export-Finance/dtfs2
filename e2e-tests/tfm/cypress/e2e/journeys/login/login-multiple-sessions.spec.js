import { MOCK_DEAL_AIN } from '@ukef/dtfs2-common/test-helpers';
import relative from '../../relativeURL';
import pages from '../../pages';
import { header, primaryNavigation } from '../../partials';
import { BANK1_MAKER1, ADMIN, T1_USER_1 } from '../../../../../e2e-fixtures';

context('Login with multiple sessions for the same user', () => {
  let dealId;
  const dealFacilities = [];

  before(() => {
    cy.insertOneDeal(MOCK_DEAL_AIN, BANK1_MAKER1).then((insertedDeal) => {
      dealId = insertedDeal._id;

      const { dealType, mockFacilities } = MOCK_DEAL_AIN;

      cy.createFacilities(dealId, mockFacilities, BANK1_MAKER1).then((createdFacilities) => {
        dealFacilities.push(...createdFacilities);
      });

      cy.submitDeal(dealId, dealType, T1_USER_1);
    });
  });

  after(() => {
    cy.deleteDeals(dealId, ADMIN);
    dealFacilities.forEach((facility) => {
      cy.deleteFacility(facility._id, BANK1_MAKER1);
    });
  });

  it('should redirect a rejected session to sign in after the same user logs in separately', () => {
    cy.loginMultipleSessions();

    cy.url().should('eq', relative('/'));
    pages.landingPage.signInHeading().should('be.visible');
    header.signOutLink().should('not.exist');

    primaryNavigation.allDealsLink().should('not.exist');
    primaryNavigation.allFacilitiesLink().should('not.exist');

    cy.login(T1_USER_1);
    cy.url().should('eq', relative('/deals/0'));

    primaryNavigation.allDealsLink().should('be.visible');
    primaryNavigation.allFacilitiesLink().should('be.visible');
  });
});
