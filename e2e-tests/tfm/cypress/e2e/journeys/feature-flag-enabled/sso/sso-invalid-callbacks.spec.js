import USERS from '../../../../fixtures/users';
import { expectLoginRequired } from '../../../../support/utils/sso-helpers';
import { getSsoEmail } from '../../../../../../support/get-sso-email';
import { tfmPages } from '../../../pages';

const TFM_SSO_MOCK_URL = Cypress.expose('TFM_SSO_MOCK_URL');

describe('SSO authentication with invalid callbacks', () => {
  const cases = [
    { description: 'missing state', modify: ({ code }) => ({ code }) },
    { description: 'mismatched state', modify: ({ code }) => ({ code, state: 'incorrect-state' }) },
    { description: 'missing login session', clearSession: true, modify: (payload) => payload },
    { description: 'invalid code', modify: ({ state }) => ({ code: 'invalid-code', state }) },
  ];

  cases.forEach(({ description, modify, clearSession }) => {
    it(`should show the problem with service page and deny access when the callback has ${description}`, () => {
      cy.request({ url: '/', followRedirect: false }).then((response) => {
        expect(response.status).to.equal(302);

        const authorizationUrl = new URL(response.headers.location);

        expect(authorizationUrl.origin).to.equal(TFM_SSO_MOCK_URL);

        const state = authorizationUrl.searchParams.get('state');

        expect(state).to.be.a('string').and.not.be.empty;

        cy.request(authorizationUrl.href).then((picker) => {
          const document = new DOMParser().parseFromString(picker.body, 'text/html');
          const account = [...document.querySelectorAll('a')].find((link) => link.textContent.trim().startsWith(`${getSsoEmail(USERS.PIM_USER_1.username)} (`));

          expect(Boolean(account), 'mock account').to.equal(true);

          const code = new URL(account.getAttribute('href'), TFM_SSO_MOCK_URL).searchParams.get('user-id');

          expect(code).to.be.a('string').and.not.be.empty;

          cy.visit('/cookies');

          if (clearSession) {
            cy.clearCookies();
          }

          cy.document().then((page) => {
            const form = page.createElement('form');
            form.method = 'POST';
            form.action = '/auth/sso-redirect/form';

            Object.entries(modify({ code, state })).forEach(([name, value]) => {
              const input = page.createElement('input');
              input.name = name;
              input.value = value;
              form.appendChild(input);
            });

            page.body.appendChild(form);

            cy.wrap(form).submit();
          });

          cy.assertText(tfmPages.problemWithServicePage.heading(), 'Sorry, there is a problem with the service');

          expectLoginRequired('/deals/0');
        });
      });
    });
  });
});
