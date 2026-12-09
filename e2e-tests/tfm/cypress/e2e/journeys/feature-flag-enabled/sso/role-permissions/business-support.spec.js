import { MOCK_DEAL_AIN } from '@ukef/dtfs2-common/test-helpers';
import { BANK1_MAKER1, ADMIN } from '../../../../../../../e2e-fixtures';
import USERS from '../../../../../fixtures/users';
import { tfmPages } from '../../../../pages';
import relative from '../../../../relativeURL';
import MOCK_DEAL_MIA from '../../../../../fixtures/deal-MIA';

describe('SSO business support permissions', () => {
  let dealId;
  let miaDealId;
  const dealFacilities = [];
  const miaFacilities = [];

  before(() => {
    cy.insertOneDeal(MOCK_DEAL_AIN, BANK1_MAKER1).then((insertedDeal) => {
      dealId = insertedDeal._id;

      const { dealType, mockFacilities } = MOCK_DEAL_AIN;
      cy.createFacilities(dealId, mockFacilities, BANK1_MAKER1).then((createdFacilities) => {
        dealFacilities.push(...createdFacilities);
      });

      cy.submitDeal(dealId, dealType, USERS.PIM_USER_1);
    });

    cy.insertOneDeal(MOCK_DEAL_MIA, BANK1_MAKER1).then((insertedDeal) => {
      miaDealId = insertedDeal._id;

      const { dealType, mockFacilities } = MOCK_DEAL_MIA;
      cy.createFacilities(miaDealId, mockFacilities, BANK1_MAKER1).then((createdFacilities) => {
        miaFacilities.push(...createdFacilities);
      });

      cy.submitDeal(miaDealId, dealType, USERS.PIM_USER_1);
    });
  });

  after(() => {
    cy.deleteDeals(dealId, ADMIN);
    cy.deleteDeals(miaDealId, ADMIN);
    [...dealFacilities, ...miaFacilities].forEach((facility) => {
      cy.deleteFacility(facility._id, BANK1_MAKER1);
    });
  });

  beforeEach(() => {
    cy.login({ user: USERS.BUSINESS_SUPPORT_USER_1 });
  });

  it('should allow business support users to edit party details', () => {
    cy.visit(relative(`/case/${dealId}/parties`));

    tfmPages.partiesPage.exporterEditLink().should('exist');
    tfmPages.partiesPage.buyerEditLink().should('exist');
    tfmPages.partiesPage.agentEditLink().should('exist');
    tfmPages.partiesPage.indemnifierEditLink().should('exist');
    tfmPages.partiesPage.bondIssuerEditLink().should('exist');
    tfmPages.partiesPage.bondBeneficiaryEditLink().should('exist');
    tfmPages.partiesPage.buyerEditLink().click();

    cy.url().should('eq', relative(`/case/${dealId}/parties/buyer`));
    tfmPages.buyerPage.urnInput().should('exist');
  });

  it('should not allow business support users to cancel a deal', () => {
    cy.visit(relative(`/case/${dealId}/deal`));

    tfmPages.caseDealPage.cancelDealButton().should('not.exist');
  });

  it('should not allow business support users to create an amendment', () => {
    const facilityId = dealFacilities[0]._id;

    cy.visit(relative(`/case/${dealId}/facility/${facilityId}`));

    tfmPages.facilityPage.facilityTabAmendments().click();

    tfmPages.amendmentsPage.addAmendmentButton().should('not.exist');
  });

  it('should not allow business support users to edit underwriting or risk on a deal awaiting a decision', () => {
    cy.visit(relative(`/case/${miaDealId}/underwriting`));

    tfmPages.underwritingPage.showAllButton().click();

    tfmPages.underwritingPage.assignLeadUnderwriterButton().should('not.exist');
    tfmPages.underwritingPage.addUnderwriterManagerDecisionButton().should('not.exist');
    tfmPages.underwritingPage.exporterTableChangeOrAddCreditRatingLink().should('not.exist');
    tfmPages.underwritingPage.exporterTableChangeLossGivenDefaultLink().should('not.exist');
    tfmPages.underwritingPage.exporterTableChangeProbabilityOfDefaultLink().should('not.exist');
    tfmPages.underwritingPage.facilityTable(miaFacilities[0]._id).changeRiskProfileLink().should('not.exist');
  });

  it('should not allow business support users to access utilisation reports', () => {
    cy.visit(relative('/utilisation-reports'));

    cy.url().should('eq', relative('/deals/0'));
  });
});
