const page = {
  visit: () => cy.visit('/admin/users/create'),

  role: (role) => cy.get(`[data-cy="role-${role}"]`),
  username: () => cy.get('[data-cy="username"]'),
  firstName: () => cy.get('[data-cy="firstName"]'),
  lastName: () => cy.get('[data-cy="lastName"]'),
  bank: () => cy.get('[data-cy="bank"]'),
  isTrustedTrue: () => cy.get('[data-cy="is-trusted-true"]'),
  isTrustedFalse: () => cy.get('[data-cy="is-trusted-false"]'),
  createUser: () => cy.get('[data-cy="create-user-add"]'),
  cancel: () => cy.get('[data-cy="create-user-cancel"]'),
  firstNameError: () => cy.get('[data-cy="firstName-error-message"]'),
  lastNameError: () => cy.get('[data-cy="lastName-error-message"]'),
  rolesError: () => cy.get('[data-cy="roles-error-message"]'),
  bankError: () => cy.get('[data-cy="bank-error-message"]'),
};

module.exports = page;
