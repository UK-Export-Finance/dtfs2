const { FACILITY_STAGE } = require('@ukef/dtfs2-common');
const relative = require('../../../../relativeURL');
const MOCK_USERS = require('../../../../../../../e2e-fixtures');
const { dashboardFacilities } = require('../../../../pages');
const { dashboardFilters } = require('../../../../partials');
const { BSS_DEAL_AIN, BSS_FACILITY_BOND_ISSUED, BSS_FACILITY_BOND_ISSUED_ABANDONED } = require('../../fixtures');

const { BANK1_MAKER1, ADMIN } = MOCK_USERS;

context('Dashboard Facilities filter by abandoned facility stage', () => {
  const ALL_FACILITIES = [];

  before(() => {
    cy.deleteGefApplications(ADMIN);
    cy.deleteDeals(ADMIN);

    cy.insertOneDeal(BSS_DEAL_AIN, BANK1_MAKER1).then((deal) => {
      cy.createFacilities(deal._id, [BSS_FACILITY_BOND_ISSUED_ABANDONED, BSS_FACILITY_BOND_ISSUED], BANK1_MAKER1).then((facilities) => {
        ALL_FACILITIES.push(...facilities);
      });
    });

    cy.login(BANK1_MAKER1);
  });

  beforeEach(() => {
    cy.saveSession();
    dashboardFacilities.visit();
    dashboardFilters.showHideButton().click();
  });

  it('filters the dashboard to only abandoned facilities and shows their bank stage', () => {
    dashboardFacilities.filters.panel.form.stage.abandoned.checkbox().click();
    dashboardFilters.panel.form.applyFiltersButton().click();

    cy.url().should('eq', relative('/dashboard/facilities/0'));

    const abandonedFacilities = ALL_FACILITIES.filter((facility) => facility.facilityStage === FACILITY_STAGE.ABANDONED);

    dashboardFacilities.rows().should('have.length', abandonedFacilities.length);

    abandonedFacilities.forEach((facility) => {
      dashboardFacilities.row.bankStage(facility._id).should('be.visible');
      cy.assertText(dashboardFacilities.row.bankStage(facility._id), FACILITY_STAGE.ABANDONED);
    });
  });
});
