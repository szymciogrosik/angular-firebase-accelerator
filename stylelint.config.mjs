import stylelint from 'stylelint';

const banGlobalStylesImportRule = 'app/no-global-styles-import';
const banGlobalStylesImportPlugin = stylelint.createPlugin(
  banGlobalStylesImportRule,
  primaryOption => (root, result) => {
    if (!primaryOption) {
      return;
    }

    root.walkAtRules(/^(use|import|forward)$/i, atRule => {
      if (/styles\.scss['"]?/.test(atRule.params)) {
        stylelint.utils.report({
          message:
            'Do not import src/styles.scss in component stylesheets (duplicates ~180 kB of global Material styles). Use CSS variables or @use "src/styles/_variables.scss" as *;',
          node: atRule,
          result,
          ruleName: banGlobalStylesImportRule
        });
      }
    });
  }
);

export default {
  customSyntax: 'postcss-scss',
  plugins: [banGlobalStylesImportPlugin],
  ignoreFiles: ['dist/**', 'docs/**', 'node_modules/**', 'coverage/**'],
  rules: {
    'block-no-empty': true,
    'color-no-invalid-hex': true,
    'declaration-block-no-duplicate-properties': true,
    'no-duplicate-selectors': null
  },
  overrides: [
    {
      files: ['src/app/**/*.scss'],
      rules: {
        'app/no-global-styles-import': true,
        'color-no-hex': true,
        'declaration-no-important': [true, {severity: 'warning'}]
      }
    }
  ]
};
