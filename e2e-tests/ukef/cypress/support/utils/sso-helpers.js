/**
 * Builds the mock SSO email address for a seeded user.
 * @param {{ username: string }} user - Seeded user.
 * @returns {string} Mock SSO email address.
 */
export const getSsoEmail = (username) => `${username.toLowerCase()}@ukexportfinance.gov.uk`;
