const { defineConfig } = require('eslint/config');
const localRules = require('./libs/eslint-local-rules');

module.exports = defineConfig([
  {
    ignores: ['**/coverage/', '**/dist/', '**/node_modules/', '**/package*.json', 'public/', 'dtfs-mongo-volume-dtfs-submissions', 'dtfs-sql-volume-dtfs-submissions'],
  },
  {
    plugins: {
      'local-rules': localRules,
    },
    rules: {
      'local-rules/no-zero-length-comparison': 'error',
    },
  },
]);
