import { today } from '@ukef/dtfs2-common/test-helpers';
import { TFM_DEAL_STAGE, TFM_FACILITY_STAGE } from '@ukef/dtfs2-common';
import relative from '../../../relativeURL';
import { ADMIN, BANK1_MAKER1, PIM_USER_1, T1_USER_1 } from '../../../../../../e2e-fixtures';
import MOCK_DEAL_MIA from '../../../../fixtures/deal-MIA';
import caseDealPage from '../../../pages/caseDealPage';
import dealsPage from '../../../pages/dealsPage';
import facilityPage from '../../../pages/facilityPage';
import { caseSubNavigation, successBanner } from '../../../partials';
import activitiesPage from '../../../pages/activities/activitiesPage';

context('Deal abandonment - submit BSS/EWCS MIA abandonment', () => {
  let dealId;
  let ukefDealId;
  const dealFacilities = [];

  before(() =>
    cy
      .insertOneDeal(MOCK_DEAL_MIA, BANK1_MAKER1)
      .then((insertedDeal) => {
        dealId = insertedDeal?._id;
        ukefDealId = insertedDeal?.details?.ukefDealId;
        return cy.createFacilities(dealId, [MOCK_DEAL_MIA.mockFacilities[0]], BANK1_MAKER1);
      })
      .then((createdFacilities) => {
        dealFacilities.push(...createdFacilities);
        return cy.submitDeal(dealId, MOCK_DEAL_MIA.dealType, T1_USER_1);
      }),
  );

  beforeEach(() => {
    cy.saveSession();
    cy.login(PIM_USER_1);
    cy.visit(relative(`/case/${dealId}/deal`));
  });

  after(() => {
    cy.deleteDeals(dealId, ADMIN);
    dealFacilities.forEach((facility) => cy.deleteFacility(facility._id, BANK1_MAKER1));
  });

  it('should abandon the deal immediately and record the abandonment activity', () => {
    cy.submitDealAbandonment({ dealId });

    cy.url().should('eq', relative(`/case/${dealId}/deal`));
    successBanner().should('exist');
    cy.assertText(successBanner(), `Deal ${ukefDealId} abandoned`);

    cy.reload();

    successBanner().should('not.exist');
    caseDealPage.cancelDealButton().should('not.exist');
    cy.assertText(caseDealPage.dealStage(), TFM_DEAL_STAGE.ABANDONED);
    cy.assertText(caseDealPage.dealFacilitiesTable.row(dealFacilities[0]._id).facilityStage(), TFM_FACILITY_STAGE.ABANDONED);

    cy.visit(relative('/deals/0'));

    cy.assertText(dealsPage.dealsTable.row(dealId).stage(), TFM_DEAL_STAGE.ABANDONED);
    dealFacilities.forEach((facility) => {
      cy.visit(relative(`/case/${dealId}/facility/${facility._id}`));
      cy.assertText(facilityPage.facilityStage(), TFM_FACILITY_STAGE.ABANDONED);
    });

    cy.visit(relative(`/case/${dealId}/deal`));
    caseSubNavigation.activityLink().click();

    activitiesPage.activitiesTimeline().contains('Deal abandoned');
    activitiesPage.activitiesTimeline().should('not.contain', 'Deal cancelled');
    activitiesPage.activitiesTimeline().contains('Deal stage:').contains('Abandoned');
    activitiesPage.activitiesTimeline().contains(`Bank request date: ${today.d_MMMM_yyyy}`);
    activitiesPage.activitiesTimeline().contains('Date effective from: -');
    activitiesPage.activitiesTimeline().contains('Comments: -');
  });
});
