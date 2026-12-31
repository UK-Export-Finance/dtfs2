const { TEST_USERS } = require('../users');
const { escapeHtml } = require('../escape-html');

/**
 * Builds account-selection links, carrying the authorization request's state
 * forward as a URL-encoded query parameter and escaping displayed account text.
 */
const createUserTable = (users, req) => {
  let html = `
    <table>
      <thead>
      <tr>
          <th>Name</th>
          <th>Roles</th>
      </tr>
      </thead>
      <tbody>
  `;
  for (const user of users) {
    html += `
      <tr>
        <td>
          <a
            href="/login-redirect-form?user-id=${user.id}&amp;state=${encodeURIComponent(req.query.state)}"
            data-user-id="${user.id}"
          >
            ${escapeHtml(user.email)} (${escapeHtml(user.givenName)} ${escapeHtml(user.familyName)})
          </a>
        </td>
        <td>${user.roles?.join(', ') ?? ''}</td>
      </tr>
    `;
  }
  html += `
      </tbody>
    </table>
  `;
  return html;
};

/**
 * Replaces Microsoft's sign-in screen with the shared mock account picker.
 * Selecting an account continues through the form-post callback handler.
 */
const oauth2AuthorizeHandler = (req, res) => {
  let html = `
    <style>
      body { font-family: sans-serif; }
      table { border-collapse: collapse; }
      th, td { border: 1px solid black; padding: 6px 12px; }
    </style>
    <h1>DTFS Authentication Mock</h1>
  `;

  html += `
    <h2>Select test user to login as</h2>
    ${createUserTable(Object.values(TEST_USERS), req)}
  `;

  res.send(html);
};

module.exports = { oauth2AuthorizeHandler };
