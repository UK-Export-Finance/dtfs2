const { DEAL_STATUS } = require('@ukef/dtfs2-common');
const MOCK_USERS = require('../../../../../../../e2e-fixtures');
const { dashboardDeals } = require('../../../../pages');
const { dashboardFilters } = require('../../../../partials');

const { BANK1_MAKER1 } = MOCK_USERS;

context('Dashboard Deals filters - Deal abandonment', () => {
  before(() => {
    cy.login(BANK1_MAKER1);
  });

  it('displays the abandoned status filter', () => {
    dashboardDeals.visit();
    dashboardFilters.showHideButton().click();

    cy.assertText(dashboardDeals.filters.panel.form.status.abandoned.label(), DEAL_STATUS.ABANDONED);
    dashboardDeals.filters.panel.form.status.abandoned.checkbox().should('exist');
    dashboardDeals.filters.panel.form.status.abandoned.checkbox().should('not.be.checked');
  });
});
