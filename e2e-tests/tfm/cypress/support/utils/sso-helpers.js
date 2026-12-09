import { REPORT_NOT_RECEIVED, getPreviousReportPeriodForBankScheduleByMonth, toIsoMonthStamp } from '@ukef/dtfs2-common';
import { UtilisationReportEntityMockBuilder } from '@ukef/dtfs2-common/test-helpers';
import { NODE_TASKS } from '../../../../e2e-fixtures';
import { getMatchingTfmFacilitiesForFeeRecords } from './getMatchingTfmFacilitiesForFeeRecords';

const TFM_SSO_MOCK_URL = Cypress.expose('TFM_SSO_MOCK_URL');

/**
 * Builds the mock SSO email address for a seeded user.
 * @param {{ username: string }} user - Seeded user.
 * @returns {string} Mock SSO email address.
 */
export const getSsoEmail = (user) => `${user.username.toLowerCase()}@ukexportfinance.gov.uk`;

/**
 * Checks that an unauthenticated request to a protected path redirects to mock SSO.
 * @param {string} path - Protected path to request.
 */
export const expectLoginRequired = (path) => {
  cy.request({ url: path, followRedirect: false }).then((response) => {
    expect(response.status).to.equal(302);

    expect(response.headers.location.startsWith(`${TFM_SSO_MOCK_URL}/`)).to.equal(true);
  });
};

/**
 * Checks the redirect from a reconciliation-only route. Invalid IDs avoid editing
 * a payment and distinguish the team guard from subsequent ID validation.
 * @param {string} location - Expected redirect location.
 */
export const expectReconcileRoute = (location) => {
  cy.request({ url: '/utilisation-reports/invalid/edit-payment/invalid', followRedirect: false }).then((response) => {
    expect(response.status).to.equal(302);

    expect(response.headers.location).to.equal(location);
  });
};

/**
 * Registers a before hook that removes existing utilisation reports and seeds
 * current-period reports for all banks visible in TFM.
 * @param {object} [report] - Report to seed for one visible bank.
 * @param {object} [feeRecord] - Fee record required when a report is supplied; its matching facility is also seeded.
 */
export const setupReports = (report, feeRecord) => {
  before(() => {
    const submissionMonth = toIsoMonthStamp(new Date());

    cy.task(NODE_TASKS.REMOVE_ALL_UTILISATION_REPORTS_FROM_DB);

    cy.task(NODE_TASKS.GET_ALL_BANKS).then((banks) => {
      const visibleBanks = banks.filter((bank) => bank.isVisibleInTfmUtilisationReports);

      expect(visibleBanks, 'banks visible in TFM utilisation reports').not.to.be.empty;

      if (report) {
        const reportBank = visibleBanks.find((bank) => bank.id === report.bankId);

        expect(reportBank, 'bank for the test report').to.exist;
        expect(feeRecord, 'fee record for the test report').to.exist;

        const currentReport = {
          ...report,
          reportPeriod: getPreviousReportPeriodForBankScheduleByMonth(reportBank.utilisationReportPeriodSchedule, submissionMonth),
        };
        const currentFeeRecord = { ...feeRecord, report: currentReport };

        cy.task(NODE_TASKS.INSERT_UTILISATION_REPORTS_INTO_DB, [currentReport]);
        cy.task(NODE_TASKS.INSERT_FEE_RECORDS_INTO_DB, [currentFeeRecord]);

        const matchingTfmFacilities = getMatchingTfmFacilitiesForFeeRecords([currentFeeRecord]);
        cy.task(NODE_TASKS.INSERT_TFM_FACILITIES_INTO_DB, matchingTfmFacilities);
      }

      const remainingReports = visibleBanks
        .filter((bank) => bank.id !== report?.bankId)
        .map((bank) =>
          UtilisationReportEntityMockBuilder.forStatus(REPORT_NOT_RECEIVED)
            .withBankId(bank.id)
            .withReportPeriod(getPreviousReportPeriodForBankScheduleByMonth(bank.utilisationReportPeriodSchedule, submissionMonth))
            .build(),
        );

      if (remainingReports.length) {
        cy.task(NODE_TASKS.INSERT_UTILISATION_REPORTS_INTO_DB, remainingReports);
      }
    });
  });
};
