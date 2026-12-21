import { T1_USER_1 } from '../../fixtures/users';

/**
 * login with multiple sessions for the same user
 * @returns {void} Logs in the user with multiple sessions handling.
 */
export const loginMultipleSessions = () => {
  const sessionId = ['multiple-sessions', T1_USER_1.username];

  // Create a new session for the user if it doesn't exist yet.
  cy.session(sessionId, () => {
    cy.login(T1_USER_1);
  });

  // Clear all cookies, local storage, and session storage to simulate a fresh browser state.
  cy.clearAllCookies();
  cy.clearAllLocalStorage();
  cy.clearAllSessionStorage();

  cy.login(T1_USER_1);

  // Restore the stale session without a validation callback that would log in again.
  cy.session(sessionId, () => {
    cy.login(T1_USER_1);
  });

  cy.visit('/deals/0');
};
