const { TFM_DEAL_STAGE } = require('@ukef/dtfs2-common');
const relative = require('../../../../relativeURL');
const MOCK_USERS = require('../../../../../../../e2e-fixtures');
const { dashboardDeals } = require('../../../../pages');
const { dashboardFilters } = require('../../../../partials');
const { BSS_DEAL_READY_FOR_CHECK, BSS_DEAL_CANCELLED, BSS_DEAL_ABANDONED } = require('../../fixtures');

const { BANK1_MAKER1, ADMIN } = MOCK_USERS;

context('Dashboard Deals filter by abandoned status', () => {
  const ALL_DEALS = [];

  before(() => {
    cy.deleteGefApplications(ADMIN);
    cy.deleteDeals(ADMIN);

    cy.insertOneDeal(BSS_DEAL_READY_FOR_CHECK, BANK1_MAKER1).then((deal) => {
      ALL_DEALS.push(deal);
    });

    cy.insertOneDeal(BSS_DEAL_CANCELLED, BANK1_MAKER1).then((deal) => {
      ALL_DEALS.push(deal);
    });

    cy.insertOneDeal(BSS_DEAL_ABANDONED, BANK1_MAKER1).then((deal) => {
      ALL_DEALS.push(deal);
    });

    cy.login(BANK1_MAKER1);
  });

  beforeEach(() => {
    cy.saveSession();
    dashboardDeals.visit();
    dashboardFilters.showHideButton().click();
  });

  it('filters the dashboard to only abandoned deals', () => {
    dashboardDeals.filters.panel.form.status.abandoned.checkbox().click();
    dashboardFilters.panel.form.applyFiltersButton().click();

    cy.url().should('eq', relative('/dashboard/deals/0'));

    const abandonedDeals = ALL_DEALS.filter(({ status }) => status === TFM_DEAL_STAGE.ABANDONED);

    dashboardDeals.rows().should('have.length', abandonedDeals.length);

    abandonedDeals.forEach((deal) => {
      cy.assertText(dashboardDeals.row.status(deal._id), TFM_DEAL_STAGE.ABANDONED);
    });
  });
});
