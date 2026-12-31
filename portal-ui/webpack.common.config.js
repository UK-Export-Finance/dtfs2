const path = require('path');
const TerserPlugin = require('terser-webpack-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');
const { webpackAliases } = require('../libs/common/src/module-aliases.cjs');

module.exports = {
  entry: {
    main: './scripts/main.js',
    govukFrontend: './scripts/govuk-frontend.js',
    mojFrontend: './scripts/moj-frontend.js',
    maskedInputs: './scripts/masked-inputs.js',
    jsEnabled: './scripts/js-enabled.js',
    multiFileUpload: './scripts/multi-file-upload.js',
    ukefexposure: './scripts/ukef-exposure.js',
    guaranteeFeePayableByBank: './scripts/guarantee-fee-payable-by-bank.js',
    printPage: './scripts/print-page.js',
    mojFilters: './scripts/moj-filters.js',
    disableFormSubmitOnSubmission: '../libs/common/src/ui-scripts/disable-form-submit-on-submission.js',
  },
  output: {
    path: path.join(__dirname, 'public/js'),
    filename: '[name].js',
    library: ['DTFS_PORTAL', '[name]'],
    libraryTarget: 'var',
  },
  target: ['web', 'es5'],
  optimization: {
    minimize: true,
    minimizer: [new TerserPlugin(), new CssMinimizerPlugin()],
  },
  resolve: {
    extensions: ['.ts', '.js'],
    alias: {
      ...webpackAliases,
      /**
       * Mirrors the '@ukef/portal-ui/*' path mapping in tsconfig.json so lint:fix's
       * no-relative-import-paths autofix (which rewrites imports to this prefix) stays resolvable by Webpack.
       */
      '@ukef/portal-ui': path.resolve(__dirname),
      'node_modules/govuk-frontend': path.resolve(__dirname, '..', 'node_modules', 'govuk-frontend'),
      'node_modules/@ministryofjustice': path.resolve(__dirname, '..', 'node_modules', '@ministryofjustice'),
      'govuk-frontend': path.resolve(__dirname, '..', 'node_modules', 'govuk-frontend'),
      '@ministryofjustice/frontend': path.resolve(__dirname, '..', 'node_modules', '@ministryofjustice', 'frontend'),
    },
  },
  module: {
    rules: [
      {
        /** Matches paths ending in `.js` for Babel processing. */
        test: /\.js$/,
        /** Excludes paths containing `node_modules` from Babel processing. */
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
        },
      },
      {
        /** Matches paths ending in `.ts` for TypeScript processing. */
        test: /\.ts$/,
        /** Excludes paths containing `node_modules` from TypeScript processing. */
        exclude: /node_modules/,
        use: {
          loader: 'ts-loader',
          options: {
            transpileOnly: true,
          },
        },
      },
      {
        /** Matches paths ending in `.css`, `.scss`, or an extension with more `s` characters. */
        test: /\.(s*)css$/,
        use: [
          {
            loader: 'file-loader',
            options: { outputPath: '../css', name: 'styles.css' },
          },
          {
            loader: 'sass-loader',
            options: {
              webpackImporter: true,
              sassOptions: {
                loadPaths: [path.resolve(__dirname, '..'), path.resolve(__dirname, '../node_modules'), path.resolve(__dirname, 'node_modules')],
              },
            },
          },
        ],
      },
    ],
  },
};
