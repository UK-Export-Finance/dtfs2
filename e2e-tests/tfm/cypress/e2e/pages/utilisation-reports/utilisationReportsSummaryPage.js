const utilisationReportsSummaryPage = {
  visit: () => cy.visit('/utilisation-reports'),
  pageHeading: () => cy.get('[data-cy="utilisation-report-heading"]'),
  heading: (submissionMonth) => cy.get(`[data-cy="${submissionMonth}-submission-month-report-period-heading"]`),
  tableRowSelector: (bankId, submissionMonth) =>
    cy.get(`[data-cy="utilisation-report-reconciliation-table-row-bank-${bankId}-submission-month-${submissionMonth}"]`),
  reportLink: (bankId, submissionMonth) => cy.get(`a[data-cy="utilisation-report-link-${bankId}-submission-month-${submissionMonth}"]`),
  readOnlyBanner: () => cy.get('[data-cy="read-only-banner"]'),
  reconciliationStatus: (bankId, submissionMonth) =>
    utilisationReportsSummaryPage.tableRowSelector(bankId, submissionMonth).find('[data-cy="utilisation-report-reconciliation-status"]'),
};

module.exports = { utilisationReportsSummaryPage };
