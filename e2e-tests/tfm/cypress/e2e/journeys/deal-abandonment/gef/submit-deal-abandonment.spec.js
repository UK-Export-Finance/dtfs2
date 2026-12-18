import { today } from '@ukef/dtfs2-common/test-helpers';
import { TFM_DEAL_STAGE, TFM_FACILITY_STAGE } from '@ukef/dtfs2-common';
import relative from '../../../relativeURL';
import { ADMIN, BANK1_MAKER1, PIM_USER_1, T1_USER_1 } from '../../../../../../e2e-fixtures';
import caseDealPage from '../../../pages/caseDealPage';
import facilityPage from '../../../pages/facilityPage';
import dealsPage from '../../../pages/dealsPage';
import { caseSubNavigation, caseSummary, successBanner } from '../../../partials';
import activitiesPage from '../../../pages/activities/activitiesPage';
import { MOCK_APPLICATION_MIA } from '../../../../fixtures/mock-gef-deals';
import { anIssuedCashFacility } from '../../../../../../e2e-fixtures/mock-gef-facilities';
import { DEAL_TYPE } from '../../../../../../gef/cypress/fixtures/constants';

context('Deal abandonment - submit GEF MIA abandonment', () => {
  let dealId;
  let facility;
  let ukefDealId;

  before(() =>
    cy
      .insertOneGefDeal(MOCK_APPLICATION_MIA, BANK1_MAKER1)
      .then((insertedDeal) => {
        dealId = insertedDeal?._id || insertedDeal?.deal?._id;
        return cy.updateGefDeal(dealId, MOCK_APPLICATION_MIA, BANK1_MAKER1);
      })
      .then(() => cy.createGefFacilities(dealId, [anIssuedCashFacility()], BANK1_MAKER1))
      .then((createdFacility) => {
        facility = createdFacility?.details;
        return cy.submitDeal(dealId, DEAL_TYPE.GEF, T1_USER_1);
      }),
  );

  beforeEach(() => {
    cy.saveSession();
    cy.login(PIM_USER_1);
    cy.visit(relative(`/case/${dealId}/deal`));
  });

  after(() => {
    cy.deleteDeals(dealId, ADMIN);
    cy.deleteFacility(facility._id, BANK1_MAKER1);
  });

  it('should abandon the deal immediately and record the abandonment activity', () => {
    caseSummary
      .ukefDealId()
      .invoke('text')
      .then((text) => {
        ukefDealId = text.trim();
      });

    cy.submitDealAbandonment({ dealId });

    cy.url().should('eq', relative(`/case/${dealId}/deal`));
    successBanner().should('exist');
    cy.then(() => cy.assertText(successBanner(), `Deal ${ukefDealId} abandoned`));

    cy.reload();

    successBanner().should('not.exist');
    caseDealPage.cancelDealButton().should('not.exist');
    cy.assertText(caseDealPage.dealStage(), TFM_DEAL_STAGE.ABANDONED);
    cy.assertText(caseDealPage.dealFacilitiesTable.row(facility._id).facilityStage(), TFM_FACILITY_STAGE.ABANDONED);
    cy.visit(relative(`/case/${dealId}/facility/${facility._id}`));
    cy.assertText(facilityPage.facilityStage(), TFM_FACILITY_STAGE.ABANDONED);

    cy.visit(relative('/deals/0'));

    cy.assertText(dealsPage.dealsTable.row(dealId).stage(), TFM_DEAL_STAGE.ABANDONED);

    cy.visit(relative(`/case/${dealId}/deal`));
    caseSubNavigation.activityLink().click();

    cy.assertText(caseSummary.ukefDealStage(), TFM_DEAL_STAGE.ABANDONED);
    activitiesPage.activitiesTimeline().contains('Deal abandoned');
    activitiesPage.activitiesTimeline().should('not.contain', 'Deal cancelled');
    activitiesPage.activitiesTimeline().contains('Deal stage:').contains('Abandoned');
    activitiesPage.activitiesTimeline().contains(`Bank request date: ${today.d_MMMM_yyyy}`);
    activitiesPage.activitiesTimeline().contains('Date effective from: -');
    activitiesPage.activitiesTimeline().contains('Comments: -');
  });
});
