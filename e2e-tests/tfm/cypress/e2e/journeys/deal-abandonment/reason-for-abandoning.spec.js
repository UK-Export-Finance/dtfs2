import relative from '../../relativeURL';
import MOCK_DEAL_MIA from '../../../fixtures/deal-MIA';
import { ADMIN, BANK1_MAKER1, PIM_USER_1 } from '../../../../../e2e-fixtures';
import caseDealPage from '../../pages/caseDealPage';
import reasonForAbandoningPage from '../../pages/deal-cancellation/reason-for-cancelling';
import { backLink, cancelLink, continueButton, errorSummary } from '../../partials';

context('Deal abandonment - reason for abandoning', () => {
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
    });

    it('should render the abandonment reason page', () => {
      cy.url().should('eq', relative(`/case/${dealId}/cancellation/reason`));

      cancelLink();
      continueButton();
      backLink();
      reasonForAbandoningPage.reasonForCancellingTextBox();
    });

    it('should render the abandonment wording', () => {
      cy.title().should('include', 'Abandonment - Reason for abandoning');
      cy.get('.govuk-caption-l').should('contain', 'Abandon deal');
      cy.get('label[for="reason-for-cancelling"]').should('contain', 'Reason for abandoning deal (optional)');
    });

    it('should validate a reason longer than 1,200 characters', () => {
      cy.keyboardInput(reasonForAbandoningPage.reasonForCancellingTextBox(), 'x'.repeat(1201));
      cy.clickContinueButton();

      errorSummary().should('exist');
      reasonForAbandoningPage.reasonForCancellingError().should('exist');
      cy.get('label[for="reason-for-cancelling"]').should('contain', 'Reason for abandoning deal (optional)');
    });

    it('should take you to the deal summary page when clicking the back link', () => {
      cy.clickBackLink();

      cy.url().should('eq', relative(`/case/${dealId}/deal`));
    });

    it('should take you to the bank request date page when clicking continue', () => {
      cy.clickContinueButton();

      cy.url().should('eq', relative(`/case/${dealId}/cancellation/bank-request-date`));
    });

    it('should take you to the cancel abandonment page when clicking the cancel link', () => {
      cy.clickCancelLink();

      cy.url().should('eq', relative(`/case/${dealId}/cancellation/cancel`));
    });

    it('should retain the reason when returning to the page', () => {
      const reason = 'A reason for abandonment';

      cy.keyboardInput(reasonForAbandoningPage.reasonForCancellingTextBox(), reason);
      cy.clickContinueButton();
      cy.clickBackLink();

      reasonForAbandoningPage.reasonForCancellingTextBox().should('have.value', reason);
    });
  });
});
