import relative from '../../relativeURL';
import MOCK_DEAL_MIA from '../../../fixtures/deal-MIA';
import { ADMIN, BANK1_MAKER1, PIM_USER_1 } from '../../../../../e2e-fixtures';
import caseDealPage from '../../pages/caseDealPage';
import { backLink } from '../../partials';
import cancelAbandonmentPage from '../../pages/deal-cancellation/cancel-cancellation';
import bankRequestDatePage from '../../pages/deal-cancellation/bank-request-date';
import checkDetailsPage from '../../pages/deal-cancellation/check-details';
import reasonForAbandoningPage from '../../pages/deal-cancellation/reason-for-cancelling';

context('Deal abandonment - cancel abandonment', () => {
  let dealId;

  before(() =>
    cy.insertOneDeal(MOCK_DEAL_MIA, BANK1_MAKER1).then((insertedDeal) => {
      dealId = insertedDeal._id;
      return cy.submitDeal(dealId, MOCK_DEAL_MIA.dealType, PIM_USER_1);
    }),
  );

  after(() => cy.deleteDeals(dealId, ADMIN));

  describe('when logged in as a PIM user', () => {
    beforeEach(() => cy.login(PIM_USER_1));

    describe('when an abandonment is not in draft', () => {
      it('should redirect to the deal summary page', () => {
        cy.visit(relative(`/case/${dealId}/deal`));
        caseDealPage.cancelDealButton().click();
        cy.clickCancelLink();

        cy.url().should('eq', relative(`/case/${dealId}/deal`));
      });
    });

    describe('when an abandonment is in draft', () => {
      beforeEach(() => {
        cy.visit(relative(`/case/${dealId}/deal`));
        caseDealPage.cancelDealButton().click();
        cy.keyboardInput(reasonForAbandoningPage.reasonForCancellingTextBox(), 'A reason');
        cy.clickContinueButton();
        cy.completeDateFormFields({ idPrefix: 'bank-request-date' });
        cy.clickContinueButton();
        checkDetailsPage.returnLink().click();
      });

      it('should render the abandonment wording', () => {
        cy.get('.govuk-caption-l').should('contain', 'Abandon deal');
      });

      it('should show the continue with deal abandonment button on the deal summary page', () => {
        cy.visit(relative(`/case/${dealId}/deal`));

        cy.assertText(caseDealPage.cancelDealButton(), 'Continue with deal abandonment');
      });

      it('should navigate to the deal summary page when clicking "yes, cancel"', () => {
        cancelAbandonmentPage.yesCancelButton().click();

        cy.url().should('eq', relative(`/case/${dealId}/deal`));
        cy.assertText(caseDealPage.cancelDealButton(), 'Abandon deal');
      });

      it('should clear the abandonment draft when clicking "yes, cancel"', () => {
        cancelAbandonmentPage.yesCancelButton().click();
        caseDealPage.cancelDealButton().click();

        reasonForAbandoningPage.reasonForCancellingTextBox().should('have.value', '');

        cy.clickContinueButton();

        bankRequestDatePage.bankRequestDateDay().should('have.value', '');
        bankRequestDatePage.bankRequestDateMonth().should('have.value', '');
        bankRequestDatePage.bankRequestDateYear().should('have.value', '');
      });

      describe('when visiting from the check details page', () => {
        beforeEach(() => {
          cy.visit(relative(`/case/${dealId}/cancellation/check-details`));
          checkDetailsPage.returnLink().click();
        });

        it('should navigate to the check details page when clicking the back link', () => {
          cy.clickBackLink();

          cy.url().should('eq', relative(`/case/${dealId}/cancellation/check-details`));
        });

        it('should navigate to the check details page when clicking "no, go back"', () => {
          cancelAbandonmentPage.noGoBackButton().click();

          cy.url().should('eq', relative(`/case/${dealId}/cancellation/check-details`));
        });
      });

      ['reason', 'bank-request-date'].forEach((page) => {
        describe(`when visiting from the ${page} page`, () => {
          beforeEach(() => {
            cy.visit(relative(`/case/${dealId}/cancellation/${page}`));
            cy.clickCancelLink();
          });

          it(`should navigate to the ${page} page when clicking the back link`, () => {
            backLink();

            cy.clickBackLink();

            cy.url().should('eq', relative(`/case/${dealId}/cancellation/${page}`));
          });

          it(`should navigate to the ${page} page when clicking "no, go back"`, () => {
            cancelAbandonmentPage.noGoBackButton().click();

            cy.url().should('eq', relative(`/case/${dealId}/cancellation/${page}`));
          });
        });
      });
    });
  });
});
