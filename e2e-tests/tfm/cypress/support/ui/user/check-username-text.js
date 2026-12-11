import { header } from '../../../e2e/partials';

/**
 * Checks that the username text in the header matches the user's first and last name.
 * @param {Object} user - User object containing first and last name.
 * @returns {void}
 */
export const checkUsernameText = (user) => cy.assertText(header.userLink(), `${user.firstName} ${user.lastName}`);
