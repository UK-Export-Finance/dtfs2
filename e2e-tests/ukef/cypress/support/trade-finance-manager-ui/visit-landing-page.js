import { TFM_URL } from '../../../../e2e-fixtures';

/**
 * Visits the landing page based on the feature flag for TFM SSO.
 * If the TFM SSO feature flag is enabled, visits the '/cookies' page; otherwise, visits the '/' page.
 * The cookies page is public, so it establishes TFM as Cypress's primary origin
 * without redirecting to the SSO mock before a subsequent cy.origin() login.
 * @returns {void} Visits the appropriate landing page based on the feature flag.
 */
export const visitTfmLandingPage = () => {
  if (Cypress.expose('FF_TFM_SSO_ENABLED') === 'true') {
    cy.visit(`${TFM_URL}/cookies`);
  } else {
    cy.visit(TFM_URL);
  }
};
