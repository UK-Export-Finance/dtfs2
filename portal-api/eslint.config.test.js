const path = require('path');
const { spawnSync } = require('child_process');

describe('regex centralisation lint rule', () => {
  const eslint = path.join(path.dirname(require.resolve('eslint/package.json')), 'bin/eslint.js');

  it.each(['server/generateApp.js', 'server/drivers/db-client.ts', 'server/constants/regex.js'])(
    'rejects regex literals and constructors in %s',
    (filePath) => {
      const processResult = spawnSync(process.execPath, [eslint, '--stdin', '--stdin-filename', filePath, '--format', 'json'], {
        cwd: __dirname,
        input: "const literal = /example/; const constructed = new RegExp('example');",
        encoding: 'utf8',
      });

      expect(processResult.status).toBe(1);
      const [result] = JSON.parse(processResult.stdout);
      const errors = result.messages.filter(({ ruleId }) => ruleId === 'no-restricted-syntax');

      expect(errors).toHaveLength(2);
      expect(errors.every(({ message }) => message.includes('libs/common/src/constants/regex.ts'))).toBe(true);
    },
  );

  it('does not restrict regex syntax in the ESLint config', () => {
    const processResult = spawnSync(process.execPath, [eslint, '--print-config', 'eslint.config.cjs'], { cwd: __dirname, encoding: 'utf8' });

    expect(processResult.status).toBe(0);
    const config = JSON.parse(processResult.stdout);

    expect(config.rules['no-restricted-syntax'][0]).toBe(0);
  });

  it('exempts the shared regex constants', () => {
    const processResult = spawnSync(
      process.execPath,
      [eslint, '--config', path.join(__dirname, 'eslint.config.cjs'), '--print-config', 'libs/common/src/constants/regex.ts'],
      { cwd: path.join(__dirname, '..'), encoding: 'utf8' },
    );

    expect(processResult.status).toBe(0);
    const config = JSON.parse(processResult.stdout);

    expect(config.rules['no-restricted-syntax'][0]).toBe(0);
  });
});
