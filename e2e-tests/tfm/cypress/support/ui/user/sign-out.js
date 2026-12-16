import { tfmPages } from '../../../e2e/pages';
import { header } from '../../../e2e/partials';

/**
 * Signs the user out and verifies that the user is redirected to the logged out page.
 * @returns {void}
 */
export const signOut = () => {
  header.signOutLink().click();

  tfmPages.userLoggedOutPage.heading().should('be.visible');
};
