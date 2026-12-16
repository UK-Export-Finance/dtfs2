const { REGEX } = require('@ukef/dtfs2-common');

/**
 * Get the SSO authorization code response for a given authorization code URL and email.
 * @param {string} authCodeUrl - The URL to request the authorization code from.
 * @param {string} email - The email to match in the SSO account picker.
 * @returns {Promise<{ code: string, state: string }>} The SSO authorization code and state.
 */
const getSsoAuthorizationCodeResponse = (authCodeUrl, email) =>
  cy.request(authCodeUrl).then(({ body }) => {
    const document = new DOMParser().parseFromString(body, 'text/html');
    const pattern = REGEX.SSO_ACCOUNT_PICKER_EMAIL(email);
    const account = [...document.querySelectorAll('a')].find((link) => pattern.test(link.textContent));

    expect(Boolean(account), `SSO account for ${email}`).to.equal(true);

    return cy.request(new URL(account.getAttribute('href'), authCodeUrl).href).then(({ body: formHtml }) => {
      const form = new DOMParser().parseFromString(formHtml, 'text/html');
      const code = form.querySelector('input[name="code"]')?.value;
      const state = form.querySelector('input[name="state"]')?.value;

      expect(code, 'SSO authorization code').to.be.a('string').and.not.be.empty;
      expect(state, 'SSO authorization state').to.be.a('string').and.not.be.empty;

      return { code, state };
    });
  });

module.exports = { getSsoAuthorizationCodeResponse };
