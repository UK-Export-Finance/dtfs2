/**
 * Builds the mock SSO email address for a seeded user.
 * @param {string} username - Seeded username.
 * @returns {string} Mock SSO email address.
 */
export const getSsoEmail = (username) => `${username.toLowerCase()}@ukexportfinance.gov.uk`;
