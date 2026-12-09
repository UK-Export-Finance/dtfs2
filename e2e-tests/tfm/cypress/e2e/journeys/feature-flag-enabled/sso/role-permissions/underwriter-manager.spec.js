import { MOCK_DEAL_AIN } from '@ukef/dtfs2-common/test-helpers';
import USERS from '../../../../../fixtures/users';
import { BANK1_MAKER1, ADMIN } from '../../../../../../../e2e-fixtures';
import MOCK_DEAL_MIA from '../../../../../fixtures/deal-MIA';
import { tfmPages } from '../../../../pages';
import relative from '../../../../relativeURL';

describe('SSO underwriter manager permissions', () => {
  let dealId;
  let ainDealId;
  const dealFacilities = [];
  const ainFacilities = [];

  before(() => {
    cy.insertOneDeal(MOCK_DEAL_MIA, BANK1_MAKER1).then((insertedDeal) => {
      dealId = insertedDeal._id;

      const { dealType, mockFacilities } = MOCK_DEAL_MIA;
      cy.createFacilities(dealId, mockFacilities, BANK1_MAKER1).then((createdFacilities) => {
        dealFacilities.push(...createdFacilities);
      });

      cy.submitDeal(dealId, dealType, USERS.PIM_USER_1);
    });

    cy.insertOneDeal(MOCK_DEAL_AIN, BANK1_MAKER1).then((insertedDeal) => {
      ainDealId = insertedDeal._id;

      const { dealType, mockFacilities } = MOCK_DEAL_AIN;
      cy.createFacilities(ainDealId, mockFacilities, BANK1_MAKER1).then((createdFacilities) => {
        ainFacilities.push(...createdFacilities);
      });

      cy.submitDeal(ainDealId, dealType, USERS.PIM_USER_1);
    });
  });

  after(() => {
    cy.deleteDeals(dealId, ADMIN);
    cy.deleteDeals(ainDealId, ADMIN);
    [...dealFacilities, ...ainFacilities].forEach((facility) => {
      cy.deleteFacility(facility._id, BANK1_MAKER1);
    });
  });

  beforeEach(() => {
    cy.login({ user: USERS.UNDERWRITER_MANAGER_1 });
  });

  it('should allow an underwriter manager to assign an underwriter, edit risk and add a decision', () => {
    cy.visit(relative(`/case/${dealId}/underwriting`));

    tfmPages.underwritingPage.showAllButton().click();

    tfmPages.underwritingPage.assignLeadUnderwriterButton().should('exist');
    tfmPages.underwritingPage.exporterTableChangeOrAddCreditRatingLink().should('exist');
    tfmPages.underwritingPage.exporterTableChangeLossGivenDefaultLink().should('exist');
    tfmPages.underwritingPage.exporterTableChangeProbabilityOfDefaultLink().should('exist');
    tfmPages.underwritingPage.facilityTable(dealFacilities[0]._id).changeRiskProfileLink().should('exist');
    tfmPages.underwritingPage.addUnderwriterManagerDecisionButton().should('exist');
  });

  it('should not allow an underwriter manager to edit parties', () => {
    cy.visit(relative(`/case/${dealId}/parties`));

    tfmPages.partiesPage.exporterEditLink().should('not.exist');
    tfmPages.partiesPage.buyerEditLink().should('not.exist');
    tfmPages.partiesPage.agentEditLink().should('not.exist');
    tfmPages.partiesPage.indemnifierEditLink().should('not.exist');
    tfmPages.partiesPage.bondIssuerEditLink().should('not.exist');
    tfmPages.partiesPage.bondBeneficiaryEditLink().should('not.exist');
  });

  it('should not allow an underwriter manager to cancel or amend an eligible deal', () => {
    cy.visit(relative(`/case/${ainDealId}/deal`));

    tfmPages.caseDealPage.cancelDealButton().should('not.exist');

    cy.visit(relative(`/case/${ainDealId}/facility/${ainFacilities[0]._id}`));

    tfmPages.facilityPage.facilityTabAmendments().click();

    tfmPages.amendmentsPage.addAmendmentButton().should('not.exist');
  });

  it('should not allow an underwriter manager to access utilisation reports', () => {
    cy.visit(relative('/utilisation-reports'));

    cy.url().should('eq', relative('/deals/0'));
  });
});
