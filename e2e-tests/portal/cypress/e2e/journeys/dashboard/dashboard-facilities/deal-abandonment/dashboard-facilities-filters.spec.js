const { FACILITY_STAGE } = require('@ukef/dtfs2-common');
const MOCK_USERS = require('../../../../../../../e2e-fixtures');
const { dashboardFacilities } = require('../../../../pages');
const { dashboardFilters } = require('../../../../partials');

const { BANK1_MAKER1 } = MOCK_USERS;

context('Dashboard Facilities filters - Deal abandonment', () => {
  before(() => {
    cy.login(BANK1_MAKER1);
  });

  it('displays the abandoned facility stage filter', () => {
    dashboardFacilities.visit();
    dashboardFilters.showHideButton().click();

    cy.assertText(dashboardFacilities.filters.panel.form.stage.abandoned.label(), FACILITY_STAGE.ABANDONED);
    dashboardFacilities.filters.panel.form.stage.abandoned.checkbox().should('exist');
    dashboardFacilities.filters.panel.form.stage.abandoned.checkbox().should('not.be.checked');
  });
});
