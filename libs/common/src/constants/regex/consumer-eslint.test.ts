import { spawnSync } from 'node:child_process';
import path from 'node:path';

describe('consumer regex lint restrictions', () => {
  const root = path.resolve(__dirname, '../../../../..');
  const eslint = path.join(path.dirname(require.resolve('eslint/package.json')), 'bin/eslint.js');

  it.each([
    ['gef-ui', 'server/utils/validateFile.js'],
    ['gef-ui', 'server/controllers/amendments/return-amendment-to-maker/post-return-amendment-to-maker.ts'],
    ['trade-finance-manager-ui', 'server/helpers/validateIds.js'],
    ['trade-finance-manager-ui', 'server/controllers/utilisation-reports/helpers/payment-form-helpers.ts'],
    ['e2e-tests', 'portal/cypress/e2e/journeys/checker/dashboard/dashboard.spec.js'],
  ])('rejects inline regexes in %s/%s', (workspace, file) => {
    const result = spawnSync(process.execPath, [eslint, '--stdin', '--stdin-filename', file, '--format', 'json'], {
      cwd: path.join(root, workspace),
      input: "const literal = /example/; const constructed = new RegExp('example'); const called = RegExp('example');",
      encoding: 'utf8',
    });

    expect(result.status).toBe(1);
    const [report] = JSON.parse(result.stdout);
    expect(report.messages.filter(({ ruleId }: { ruleId: string }) => ruleId === 'no-restricted-syntax')).toHaveLength(3);
  });

  it.each([
    ['gef-ui', 'server/utils/validateIds.test.js'],
    ['trade-finance-manager-ui', 'server/helpers/validateIds.test.js'],
    ['e2e-tests', 'support/webpack-preprocessor.js'],
  ])('leaves test or build configuration patterns alone in %s/%s', (workspace, file) => {
    const result = spawnSync(process.execPath, [eslint, '--print-config', file], { cwd: path.join(root, workspace), encoding: 'utf8' });

    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout).rules['no-restricted-syntax'][0]).toBe(0);
  });
});
