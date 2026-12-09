import { MOCK_DEAL_AIN } from '@ukef/dtfs2-common/test-helpers';
import USERS from '../../../../../fixtures/users';
import { BANK1_MAKER1, ADMIN } from '../../../../../../../e2e-fixtures';
import MOCK_DEAL_MIA from '../../../../../fixtures/deal-MIA';
import { tfmPages } from '../../../../pages';
import relative from '../../../../relativeURL';

describe('SSO underwriting support permissions', () => {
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
    cy.login({ user: USERS.UNDERWRITING_SUPPORT_1 });
  });

  it('should allow underwriting support to access its task after the preceding tasks are complete', () => {
    cy.signOut();

    cy.login({ user: USERS.BUSINESS_SUPPORT_USER_1 });

    cy.visit(relative(`/case/${dealId}/tasks`));

    tfmPages.tasksPage.filterRadioAllTasks().click();
    tfmPages.tasksPage.tasks.row(1, 1).link().click();
    tfmPages.taskPage.taskStatusRadioInputDone().click();
    cy.clickSubmitButton();

    tfmPages.tasksPage.filterRadioAllTasks().click();
    tfmPages.tasksPage.tasks.row(1, 2).link().click();
    tfmPages.taskPage.taskStatusRadioInputDone().click();
    cy.clickSubmitButton();

    tfmPages.tasksPage.filterRadioAllTasks().click();
    tfmPages.tasksPage.tasks.row(1, 3).link().should('not.exist');

    cy.signOut();

    cy.login({ user: USERS.UNDERWRITING_SUPPORT_1 });

    cy.visit(relative(`/case/${dealId}/tasks`));

    tfmPages.tasksPage.filterRadioAllTasks().click();
    tfmPages.tasksPage.tasks.row(1, 3).link().should('exist');
  });

  it('should not allow underwriting support users to edit parties or underwriting', () => {
    cy.visit(relative(`/case/${dealId}/parties`));

    tfmPages.partiesPage.exporterEditLink().should('not.exist');
    tfmPages.partiesPage.buyerEditLink().should('not.exist');
    tfmPages.partiesPage.agentEditLink().should('not.exist');
    tfmPages.partiesPage.indemnifierEditLink().should('not.exist');
    tfmPages.partiesPage.bondIssuerEditLink().should('not.exist');
    tfmPages.partiesPage.bondBeneficiaryEditLink().should('not.exist');

    cy.visit(relative(`/case/${dealId}/underwriting`));

    tfmPages.underwritingPage.showAllButton().click();

    tfmPages.underwritingPage.assignLeadUnderwriterButton().should('not.exist');
    tfmPages.underwritingPage.exporterTableChangeOrAddCreditRatingLink().should('not.exist');
    tfmPages.underwritingPage.exporterTableChangeLossGivenDefaultLink().should('not.exist');
    tfmPages.underwritingPage.exporterTableChangeProbabilityOfDefaultLink().should('not.exist');
    tfmPages.underwritingPage.facilityTable(dealFacilities[0]._id).changeRiskProfileLink().should('not.exist');
    tfmPages.underwritingPage.addUnderwriterManagerDecisionButton().should('not.exist');
  });

  it('should not allow underwriting support users to cancel or amend an eligible deal', () => {
    cy.visit(relative(`/case/${ainDealId}/deal`));

    tfmPages.caseDealPage.cancelDealButton().should('not.exist');

    cy.visit(relative(`/case/${ainDealId}/facility/${ainFacilities[0]._id}`));

    tfmPages.facilityPage.facilityTabAmendments().click();

    tfmPages.amendmentsPage.addAmendmentButton().should('not.exist');
  });

  it('should not allow underwriting support users to access utilisation reports', () => {
    cy.visit(relative('/utilisation-reports'));

    cy.url().should('eq', relative('/deals/0'));
  });
});
