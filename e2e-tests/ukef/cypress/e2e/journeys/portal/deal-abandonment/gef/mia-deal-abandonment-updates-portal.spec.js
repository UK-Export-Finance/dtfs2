import { today } from '@ukef/dtfs2-common/test-helpers';
import { DEAL_STATUS, FACILITY_STAGE, PORTAL_ACTIVITY_LABEL, UKEF } from '@ukef/dtfs2-common';
import relative from '../../../../relativeURL';
import { applicationActivities } from '../../../../../../../gef/cypress/e2e/pages/application-activities';
import { applicationDetails } from '../../../../../../../gef/cypress/e2e/pages/application-details';
import { statusBanner } from '../../../../../../../gef/cypress/e2e/pages/application-status-banner';
import MOCK_USERS from '../../../../../../../e2e-fixtures/portal-users.fixture';
import { MOCK_APPLICATION_MIA_DRAFT } from '../../../../../../../gef/cypress/fixtures/mocks/mock-deals';
import { multipleMockGefFacilities } from '../../../../../../../e2e-fixtures/mock-gef-facilities';
import { PIM_USER_1, TFM_URL } from '../../../../../../../e2e-fixtures';

const { BANK1_MAKER1 } = MOCK_USERS;

context('GEF MIA deal - When TFM submits a deal abandonment - Portal status and activity feed should be updated', () => {
  let gefDeal;
  let dealId;

  const { issuedCashFacility, unissuedCashFacility, issuedContingentFacility, unissuedContingentFacility } = multipleMockGefFacilities({
    facilityEndDateEnabled: true,
  });
  const facilities = [issuedCashFacility, unissuedCashFacility, { ...issuedContingentFacility, ukefFacilityId: '0000000018' }, unissuedContingentFacility];

  before(() => {
    cy.insertOneGefDeal(MOCK_APPLICATION_MIA_DRAFT, BANK1_MAKER1).then((insertedDeal) => {
      gefDeal = insertedDeal;
      dealId = gefDeal._id;

      cy.updateGefDeal(dealId, MOCK_APPLICATION_MIA_DRAFT, BANK1_MAKER1);

      cy.createGefFacilities(dealId, facilities, BANK1_MAKER1).then(() => {
        cy.makerLoginSubmitGefDealForReview(gefDeal);
        cy.checkerLoginSubmitGefDealToUkef(gefDeal);
        cy.clearSessionCookies();

        cy.visit(TFM_URL);
        cy.tfmLogin(PIM_USER_1);

        cy.submitDealAbandonment({ dealId });

        cy.getOneGefDeal(dealId, BANK1_MAKER1).then((latestDeal) => {
          gefDeal = latestDeal;
        });
      });
    });
  });

  beforeEach(() => {
    cy.clearSessionCookies();
    cy.login(BANK1_MAKER1);
    cy.saveSession();

    cy.visit(relative(`/gef/application-details/${dealId}`));

    applicationActivities.subNavigationBarActivities().click();
  });

  after(() => {
    cy.clearCookies();
    cy.clearSessionCookies();
  });

  it(`should update the deal status to ${DEAL_STATUS.ABANDONED}`, () => {
    cy.assertText(statusBanner.bannerStatus(), DEAL_STATUS.ABANDONED);
  });

  it(`should update all facility statuses to ${FACILITY_STAGE.ABANDONED}`, () => {
    applicationActivities.subNavigationBarApplication().click();

    applicationDetails.facilitySummaryList().should('have.length', facilities.length);
    for (const index of facilities.keys()) {
      cy.assertText(applicationDetails.facilitySummaryListTable(index).hasBeenIssuedValue(), FACILITY_STAGE.ABANDONED);
    }
  });

  describe('activity feed', () => {
    describe(PORTAL_ACTIVITY_LABEL.DEAL_ABANDONED, () => {
      const activity = PORTAL_ACTIVITY_LABEL.DEAL_ABANDONED;

      it('should render an activity title', () => {
        cy.assertText(applicationActivities.title(activity), activity);
      });

      it('should render an activity byline', () => {
        cy.assertText(applicationActivities.byline(activity), `by ${UKEF.ACRONYM}`);
      });

      it('should render a date', () => {
        // NOTE: we cannot reliably assert the time - only the date.
        applicationActivities.date(activity).contains(today.d_MMMM_yyyy);
      });

      it('should render a deal link', () => {
        cy.assertText(applicationActivities.dealLink(dealId), `Deal ID ${gefDeal.ukefDealId}`);

        applicationActivities.dealLink(dealId).should('have.attr', 'href', `/gef/application-details/${dealId}`);
      });

      it('should render a previous status tag', () => {
        cy.assertText(applicationActivities.previousStatusTag(dealId), DEAL_STATUS.IN_PROGRESS_BY_UKEF);
      });

      it('should render a new status tag', () => {
        cy.assertText(applicationActivities.newStatusTag(dealId), DEAL_STATUS.ABANDONED);
      });
    });

    describe(PORTAL_ACTIVITY_LABEL.MIA_SUBMISSION, () => {
      const activity = PORTAL_ACTIVITY_LABEL.MIA_SUBMISSION;

      it('should render an activity title', () => {
        cy.assertText(applicationActivities.title(activity), activity);
      });
    });
  });
});
