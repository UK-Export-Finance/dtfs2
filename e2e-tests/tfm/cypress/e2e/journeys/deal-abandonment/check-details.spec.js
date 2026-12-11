import { threeMonthsOneDay } from '@ukef/dtfs2-common/test-helpers';
import relative from '../../relativeURL';
import MOCK_DEAL_MIA from '../../../fixtures/deal-MIA';
import { ADMIN, BANK1_MAKER1, PIM_USER_1 } from '../../../../../e2e-fixtures';
import caseDealPage from '../../pages/caseDealPage';
import { errorSummary } from '../../partials';
import checkDetailsPage from '../../pages/deal-cancellation/check-details';
import reasonForAbandoningPage from '../../pages/deal-cancellation/reason-for-cancelling';

context('Deal abandonment - check details', () => {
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
      cy.completeDateFormFields({ idPrefix: 'bank-request-date' });
      cy.clickContinueButton();
    });

    it('should render abandonment details without an effective from date', () => {
      cy.url().should('eq', relative(`/case/${dealId}/cancellation/check-details`));

      cy.title().should('include', 'Check details before abandoning deal');
      cy.get('.govuk-caption-l').should('contain', 'Abandon deal');
      cy.get('label[for="check-details"]').should('contain', 'Check details before abandoning deal');
      cy.assertText(cy.get('[data-cy="reason-heading"]'), 'Reason for abandoning deal');
      cy.get('[data-cy="warning"]').should('contain', 'When you abandon the deal it cannot be undone');
      cy.get('[data-cy="effective-from-heading"]').should('not.exist');
      checkDetailsPage.effectiveFromResponse().should('not.exist');
      checkDetailsPage.effectiveFromLink().should('not.exist');
      cy.get('input[name="effectiveFrom"]').should('not.exist');
      cy.assertText(checkDetailsPage.dealDeletionButton(), 'Abandon deal');
      checkDetailsPage.reasonResponse().should('exist');
      checkDetailsPage.bankRequestDateResponse().should('exist');
    });

    it('should take you back through the abandonment flow without an effective from date page when clicking the back link', () => {
      cy.clickBackLink();

      cy.url().should('eq', relative(`/case/${dealId}/cancellation/bank-request-date`));

      cy.clickBackLink();

      cy.url().should('eq', relative(`/case/${dealId}/cancellation/reason`));

      cy.clickBackLink();

      cy.url().should('eq', relative(`/case/${dealId}/deal`));
    });

    it('should take you to the cancel abandonment page when clicking the return to deal summary link', () => {
      checkDetailsPage.returnLink().click();

      cy.url().should('eq', relative(`/case/${dealId}/cancellation/cancel`));
    });

    describe('reason for abandoning deal - change link', () => {
      beforeEach(() => {
        checkDetailsPage.reasonLink().click();
      });

      it('should redirect to the reason for abandoning page', () => {
        cy.url().should('eq', relative(`/case/${dealId}/cancellation/reason?status=change`));
      });

      it('should update the check details page with the new reason', () => {
        const reason = 'A reason for abandonment';

        cy.keyboardInput(reasonForAbandoningPage.reasonForCancellingTextBox(), reason);
        cy.clickContinueButton();
        cy.clickContinueButton();

        cy.url().should('eq', relative(`/case/${dealId}/cancellation/check-details`));
        cy.assertText(checkDetailsPage.reasonResponse(), reason);
        checkDetailsPage.effectiveFromResponse().should('not.exist');
      });

      it('should return you to the check details page when clicking the back link', () => {
        cy.clickBackLink();

        cy.url().should('eq', relative(`/case/${dealId}/cancellation/check-details`));
      });

      it('should return you to the check details page when clicking the back link after validation errors', () => {
        cy.keyboardInput(reasonForAbandoningPage.reasonForCancellingTextBox(), 'x'.repeat(1201));
        cy.clickContinueButton();
        errorSummary();

        cy.clickBackLink();

        cy.url().should('eq', relative(`/case/${dealId}/cancellation/check-details`));
      });
    });

    describe('bank request date - change link', () => {
      beforeEach(() => {
        checkDetailsPage.bankRequestDateLink().click();
      });

      it('should redirect to the bank request date page', () => {
        cy.url().should('eq', relative(`/case/${dealId}/cancellation/bank-request-date?status=change`));
      });

      it('should update the check details page with the new bank request date', () => {
        cy.completeDateFormFields({ idPrefix: 'bank-request-date', date: threeMonthsOneDay.date });
        cy.clickContinueButton();

        cy.url().should('eq', relative(`/case/${dealId}/cancellation/check-details`));
        cy.assertText(checkDetailsPage.bankRequestDateResponse(), threeMonthsOneDay.d_MMMM_yyyy);
        checkDetailsPage.effectiveFromResponse().should('not.exist');
      });

      it('should return you to the check details page when clicking the back link', () => {
        cy.clickBackLink();

        cy.url().should('eq', relative(`/case/${dealId}/cancellation/check-details`));
      });

      it('should return you to the check details page when clicking the back link after validation errors', () => {
        cy.completeDateFormFields({ idPrefix: 'bank-request-date', day: null, month: null, year: '1' });
        cy.clickContinueButton();
        errorSummary();

        cy.clickBackLink();

        cy.url().should('eq', relative(`/case/${dealId}/cancellation/check-details`));
      });
    });
  });
});
