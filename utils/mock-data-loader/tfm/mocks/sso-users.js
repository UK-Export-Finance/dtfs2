const { createHash } = require('node:crypto');
const { GUID_FORMAT_REGEX } = require('@ukef/dtfs2-common');

/**
 * Shared synthetic SSO accounts for seeding and the local Entra mock.
 * Each item contains the account name, given name, family name and TFM roles.
 * SSO requires distinct email addresses; the legacy password fixtures share one.
 */
const accounts = [
  ['BUSINESS_SUPPORT_USER_1', 'John', 'Davies', ['BUSINESS_SUPPORT']],
  ['BUSINESS_SUPPORT_USER_2', 'Sarah', 'Walker', ['BUSINESS_SUPPORT']],
  ['UNDERWRITING_SUPPORT_1', 'Ben', 'Wilson', ['UNDERWRITING_SUPPORT']],
  ['UNDERWRITING_SUPPORT_2', 'Rachel', 'Smith', ['UNDERWRITING_SUPPORT']],
  ['UNDERWRITER_MANAGER_1', 'Benjamin', 'Jones', ['UNDERWRITER_MANAGERS']],
  ['UNDERWRITER_MANAGER_2', 'Jonathan', 'Roberts', ['UNDERWRITER_MANAGERS']],
  ['UNDERWRITER_1', 'Olivia', 'Williams', ['UNDERWRITERS']],
  ['UNDERWRITER_2', 'James', 'Smith', ['UNDERWRITERS']],
  ['UNDERWRITER_3', 'Rachel', 'Jones', ['UNDERWRITERS']],
  ['RISK_MANAGER_1', 'Steven', 'Robinson', ['RISK_MANAGERS']],
  ['PIM_USER_1', 'Adam', 'Last', ['PIM']],
  ['QA', 'Caroline-Test', 'Taylor', ['UNDERWRITER_MANAGERS', 'PIM']],
  ['PDC_READ', 'PDC', 'Read', ['PDC_READ']],
  ['PDC_RECONCILE', 'PDC', 'Reconcile', ['PDC_RECONCILE']],
  ['PIM_PDC_RECONCILE', 'PIM and', 'PDC Reconcile', ['PIM', 'PDC_RECONCILE']],
];

/**
 * Indexes accounts by name, deriving a stable GUID-shaped mock object ID and a
 * unique email address. Stable identities let repeated SSO logins upsert the
 * same user; these IDs are mocked and are not real Entra object IDs.
 */
const TEST_USERS = Object.fromEntries(
  accounts.map(([username, givenName, familyName, roles]) => [
    username,
    {
      id: createHash('sha256').update(username).digest('hex').slice(0, 32).replace(GUID_FORMAT_REGEX, '$1-$2-$3-$4-$5'),
      givenName,
      familyName,
      email: `${username.toLowerCase()}@ukexportfinance.gov.uk`,
      roles,
    },
  ]),
);

module.exports = { TEST_USERS };
