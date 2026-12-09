import { MOCK_DEAL_AIN, UtilisationReportEntityMockBuilder } from '@ukef/dtfs2-common/test-helpers';
import { PENDING_RECONCILIATION } from '@ukef/dtfs2-common';
import { FeeRecordEntityMockBuilder } from '@ukef/dtfs2-common/test-helpers';
import { FEE_RECORD_STATUS } from '@ukef/dtfs2-common';
import USERS from '../../../../../fixtures/users';
import { ADMIN, BANK1_MAKER1, NODE_TASKS } from '../../../../../../../e2e-fixtures';
import relative from '../../../../relativeURL';
import { primaryNavigation } from '../../../../partials';
import { tfmPages } from '../../../../pages';
import { expectReconcileRoute, setupReports } from '../../../../../support/utils/sso-helpers';
import MOCK_DEAL_MIA from '../../../../../fixtures/deal-MIA';

const { premiumPaymentsContent, keyingSheetContent } = tfmPages.utilisationReportPage.tabs;

const bankId = '961';
const reportId = 1;

const report = UtilisationReportEntityMockBuilder.forStatus(PENDING_RECONCILIATION).withId(reportId).withBankId(bankId).build();
const feeRecordAtToDoStatus = FeeRecordEntityMockBuilder.forReport(report).withId(1).withStatus(FEE_RECORD_STATUS.TO_DO).build();

describe('SSO PDC permissions', () => {
  let ainDealId;
  let miaDealId;
  const ainFacilities = [];
  const miaFacilities = [];

  setupReports(report, feeRecordAtToDoStatus);

  before(() => {
    cy.insertOneDeal(MOCK_DEAL_AIN, BANK1_MAKER1).then((insertedDeal) => {
      ainDealId = insertedDeal._id;

      const { dealType, mockFacilities } = MOCK_DEAL_AIN;
      cy.createFacilities(ainDealId, mockFacilities, BANK1_MAKER1).then((createdFacilities) => {
        ainFacilities.push(...createdFacilities);
      });

      cy.submitDeal(ainDealId, dealType, USERS.PIM_USER_1);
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
    cy.deleteDeals(ainDealId, ADMIN);
    cy.deleteDeals(miaDealId, ADMIN);
    [...ainFacilities, ...miaFacilities].forEach((facility) => {
      cy.deleteFacility(facility._id, BANK1_MAKER1);
    });

    cy.task(NODE_TASKS.DELETE_ALL_FROM_SQL_DB);
    cy.task(NODE_TASKS.REINSERT_ZERO_THRESHOLD_PAYMENT_MATCHING_TOLERANCES);
  });

  describe('PDC permissions', () => {
    it('should deny a non-PDC user access to utilisation reports', () => {
      cy.login({ user: USERS.PIM_USER_1 });

      cy.url().should('eq', relative('/deals/0'));

      primaryNavigation.bankReportsLink().should('not.exist');

      cy.visit('/utilisation-reports');

      cy.url().should('eq', relative('/deals/0'));
    });

    it('should allow PDC_READ to view reports but deny a direct reconciliation request', () => {
      cy.login({ user: USERS.PDC_READ });

      cy.url().should('eq', relative('/utilisation-reports'));

      cy.checkUsernameText(USERS.PDC_READ);

      tfmPages.utilisationReportsSummaryPage.pageHeading().should('be.visible');

      tfmPages.utilisationReportsSummaryPage.readOnlyBanner().should('be.visible');

      expectReconcileRoute('/home');

      cy.visit(`/utilisation-reports/${reportId}`);

      premiumPaymentsContent.addAPaymentButton().should('not.exist');
      premiumPaymentsContent.generateKeyingDataButton().should('not.exist');
      premiumPaymentsContent.createRecordCorrectionRequestButton().should('not.exist');
      keyingSheetContent.markAsDoneButton().should('not.exist');
      keyingSheetContent.markAsToDoButton().should('not.exist');

      premiumPaymentsContent.howToAddPaymentsText().should('not.exist');
      premiumPaymentsContent.howToGenerateKeyingDataText().should('not.exist');
    });

    it('should allow PDC_RECONCILE through the reconciliation route guard', () => {
      cy.login({ user: USERS.PDC_RECONCILE });

      cy.url().should('eq', relative('/utilisation-reports'));

      cy.checkUsernameText(USERS.PDC_RECONCILE);

      tfmPages.utilisationReportsSummaryPage.pageHeading().should('be.visible');

      tfmPages.utilisationReportsSummaryPage.readOnlyBanner().should('not.exist');

      cy.visit(`/utilisation-reports/${reportId}`);

      premiumPaymentsContent.addAPaymentButton().should('exist');
      premiumPaymentsContent.generateKeyingDataButton().should('exist');
      premiumPaymentsContent.createRecordCorrectionRequestButton().should('exist');
      keyingSheetContent.markAsDoneButton().should('exist');
      keyingSheetContent.markAsToDoButton().should('exist');

      cy.assertText(
        premiumPaymentsContent.howToAddPaymentsText(),
        `Received payments are entered against reported fees through selection and then selection of the 'Add a payment' button.`,
      );

      cy.assertText(
        premiumPaymentsContent.howToGenerateKeyingDataText(),
        `When payments show as matched, the data for keying into ACBS will be automatically generated when the 'Generate keying data' button is selected.`,
      );

      premiumPaymentsContent.receivedPaymentsText().should('not.exist');
    });

    it('should combine permissions for a multi-role user and use the non-PDC landing page', () => {
      cy.login({ user: USERS.PIM_PDC_RECONCILE });

      cy.url().should('eq', relative('/deals/0'));

      cy.checkUsernameText(USERS.PIM_PDC_RECONCILE);

      cy.visit(relative('/utilisation-reports'));

      tfmPages.utilisationReportsSummaryPage.pageHeading().should('be.visible');

      tfmPages.utilisationReportsSummaryPage.readOnlyBanner().should('not.exist');

      cy.visit(`/utilisation-reports/${reportId}`);

      premiumPaymentsContent.addAPaymentButton().should('exist');
      premiumPaymentsContent.generateKeyingDataButton().should('exist');
      premiumPaymentsContent.createRecordCorrectionRequestButton().should('exist');
      keyingSheetContent.markAsDoneButton().should('exist');
      keyingSheetContent.markAsToDoButton().should('exist');

      cy.assertText(
        premiumPaymentsContent.howToAddPaymentsText(),
        `Received payments are entered against reported fees through selection and then selection of the 'Add a payment' button.`,
      );

      cy.assertText(
        premiumPaymentsContent.howToGenerateKeyingDataText(),
        `When payments show as matched, the data for keying into ACBS will be automatically generated when the 'Generate keying data' button is selected.`,
      );

      premiumPaymentsContent.receivedPaymentsText().should('not.exist');
    });

    [USERS.PDC_READ, USERS.PDC_RECONCILE].forEach((user) => {
      it(`should not allow ${user.username} to cancel or amend an eligible deal`, () => {
        cy.login({ user });

        cy.visit(relative(`/case/${ainDealId}/deal`));

        tfmPages.caseDealPage.cancelDealButton().should('not.exist');

        cy.visit(relative(`/case/${ainDealId}/facility/${ainFacilities[0]._id}`));

        tfmPages.facilityPage.facilityTabAmendments().click();

        tfmPages.amendmentsPage.addAmendmentButton().should('not.exist');
      });

      it(`should not allow ${user.username} to edit parties`, () => {
        cy.login({ user });

        cy.visit(relative(`/case/${ainDealId}/parties`));

        tfmPages.partiesPage.exporterEditLink().should('not.exist');
        tfmPages.partiesPage.buyerEditLink().should('not.exist');
        tfmPages.partiesPage.agentEditLink().should('not.exist');
        tfmPages.partiesPage.indemnifierEditLink().should('not.exist');
        tfmPages.partiesPage.bondIssuerEditLink().should('not.exist');
        tfmPages.partiesPage.bondBeneficiaryEditLink().should('not.exist');
      });

      it(`should not allow ${user.username} to edit underwriting or risk on a deal awaiting a decision`, () => {
        cy.login({ user });

        cy.visit(relative(`/case/${miaDealId}/underwriting`));

        tfmPages.underwritingPage.showAllButton().click();

        tfmPages.underwritingPage.assignLeadUnderwriterButton().should('not.exist');
        tfmPages.underwritingPage.addUnderwriterManagerDecisionButton().should('not.exist');
        tfmPages.underwritingPage.exporterTableChangeOrAddCreditRatingLink().should('not.exist');
        tfmPages.underwritingPage.exporterTableChangeLossGivenDefaultLink().should('not.exist');
        tfmPages.underwritingPage.exporterTableChangeProbabilityOfDefaultLink().should('not.exist');
        tfmPages.underwritingPage.facilityTable(miaFacilities[0]._id).changeRiskProfileLink().should('not.exist');
      });
    });

    it('should allow a PIM and PDC reconcile user to cancel and amend an eligible deal', () => {
      cy.login({ user: USERS.PIM_PDC_RECONCILE });

      cy.visit(relative(`/case/${ainDealId}/deal`));

      tfmPages.caseDealPage.cancelDealButton().should('exist');

      cy.visit(relative(`/case/${ainDealId}/facility/${ainFacilities[0]._id}`));

      tfmPages.facilityPage.facilityTabAmendments().click();

      tfmPages.amendmentsPage.addAmendmentButton().should('exist');
    });
  });
});
