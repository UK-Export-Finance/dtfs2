export const login = ({ username, password }) => {
  cy.loginOTP({ username, password });

  // The successful login response uses a meta refresh. Wait for it to finish
  // before another visit can replace the transitional login page.
  cy.url().should('not.include', '/login');
};
