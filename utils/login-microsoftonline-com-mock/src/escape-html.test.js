const assert = require('node:assert/strict');
const { test } = require('node:test');
const { escapeHtml } = require('./escape-html');
const { loginRedirectFormHandler } = require('./routes/login-redirect-form');
const { TEST_USERS } = require('./users');

test('escapes every HTML-sensitive character, including repeated characters', () => {
  assert.equal(escapeHtml(`&<>"'&`), '&amp;&lt;&gt;&quot;&#39;&amp;');
  assert.equal(escapeHtml('plain text'), 'plain text');
});

test('escapes request-controlled state in the redirect form', () => {
  const state = `"><b title="x">&'`;
  const req = { query: { 'user-id': Object.values(TEST_USERS)[0].id, state } };
  let html;
  const res = {
    send: (body) => {
      html = body;
    },
  };

  loginRedirectFormHandler(req, res);

  assert.ok(html.includes('name="state" value="&quot;&gt;&lt;b title=&quot;x&quot;&gt;&amp;&#39;"'));
  assert.ok(!html.includes(state));
});
