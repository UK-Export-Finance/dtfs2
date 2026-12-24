import { TFM_URL } from '../../../../e2e-fixtures';
import * as caseDealPage from '../../../../tfm/cypress/e2e/pages/caseDealPage';
import * as checkDetailsPage from '../../../../tfm/cypress/e2e/pages/deal-cancellation/check-details';

/**
 * Submits an MIA deal abandonment in tfm
 *
 * @param params
 * @param {string} params.dealId - the deal id
 */
export const submitDealAbandonment = ({ dealId }) => {
  cy.visit(`${TFM_URL}/case/${dealId}/deal`);

  caseDealPage.cancelDealButton().click();
  cy.clickContinueButton();

  cy.completeDateFormFields({ idPrefix: 'bank-request-date' });
  cy.clickContinueButton();

  checkDetailsPage.dealDeletionButton().click();
};
