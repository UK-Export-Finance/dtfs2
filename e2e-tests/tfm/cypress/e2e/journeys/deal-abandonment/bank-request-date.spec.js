import { today, twelveMonthsOneDayAgo, twelveMonthsOneDay } from '@ukef/dtfs2-common/test-helpers';
import relative from '../../relativeURL';
import MOCK_DEAL_MIA from '../../../fixtures/deal-MIA';
import { ADMIN, BANK1_MAKER1, PIM_USER_1 } from '../../../../../e2e-fixtures';
import caseDealPage from '../../pages/caseDealPage';
import { backLink, cancelLink, continueButton, errorSummary } from '../../partials';
import bankRequestDatePage from '../../pages/deal-cancellation/bank-request-date';

context('Deal abandonment - bank request date', () => {
  let dealId;

  before(() =>
    cy.insertOneDeal(MOCK_DEAL_MIA, BANK1_MAKER1).then((insertedDeal) => {
      dealId = insertedDeal._id;
      return cy.submitDeal(dealId, MOCK_DEAL_MIA.dealType, PIM_USER_1);
    }),
  );

  after(() => cy.deleteDeals(dealId, ADMIN));

  describe('when logged in as a PIM user', () => {
    beforeEach(() => {
      cy.login(PIM_USER_1);
      cy.visit(relative(`/case/${dealId}/deal`));
      caseDealPage.cancelDealButton().click();
      cy.clickContinueButton();
    });

    it('should render the abandonment bank request date page', () => {
      cy.url().should('eq', relative(`/case/${dealId}/cancellation/bank-request-date`));

      cancelLink();
      continueButton();
      backLink();
      bankRequestDatePage.bankRequestDateDay();
      bankRequestDatePage.bankRequestDateMonth();
      bankRequestDatePage.bankRequestDateYear();
    });

    it('should render the abandonment wording', () => {
      cy.title().should('include', 'Abandonment - Bank request date');
      cy.get('.govuk-caption-l').should('contain', 'Abandon deal');
    });

    it('should validate a date more than 12 months in the future', () => {
      cy.completeDateFormFields({ idPrefix: 'bank-request-date', date: twelveMonthsOneDay.date });
      cy.clickContinueButton();

      errorSummary().contains('The bank request date cannot exceed 12 months in the future from the submission date');
      cy.get('.govuk-caption-l').should('contain', 'Abandon deal');
    });

    it('should validate a date more than 12 months in the past', () => {
      cy.completeDateFormFields({ idPrefix: 'bank-request-date', date: twelveMonthsOneDayAgo.date });
      cy.clickContinueButton();

      errorSummary().contains('The bank request date cannot exceed 12 months in the past from the submission date');
    });

    it('should take you to the reason for abandoning page when clicking the back link', () => {
      cy.clickBackLink();

      cy.url().should('eq', relative(`/case/${dealId}/cancellation/reason`));
    });

    it('should take you directly to the check details page when clicking continue', () => {
      cy.completeDateFormFields({ idPrefix: 'bank-request-date' });
      cy.clickContinueButton();

      cy.url().should('eq', relative(`/case/${dealId}/cancellation/check-details`));
    });

    it('should take you to the cancel abandonment page when clicking the cancel link', () => {
      cy.clickCancelLink();

      cy.url().should('eq', relative(`/case/${dealId}/cancellation/cancel`));
    });

    it('should retain the bank request date when returning to the page', () => {
      cy.completeDateFormFields({ idPrefix: 'bank-request-date' });
      cy.clickContinueButton();
      cy.clickBackLink();

      bankRequestDatePage.bankRequestDateDay().should('have.value', today.day);
      bankRequestDatePage.bankRequestDateMonth().should('have.value', today.month);
      bankRequestDatePage.bankRequestDateYear().should('have.value', today.year);
    });
  });
});
