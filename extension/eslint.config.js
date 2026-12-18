import js from '@eslint/js';
import globals from 'globals';

/**
 * Flat ESLint config.
 * - Service worker + extension pages run as ES modules with the Chrome extension API.
 * - The content script runs in the page world (no ES module imports allowed there).
 */
export default [
  { ignores: ['dist/**', 'node_modules/**', '*.zip'] },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.serviceworker,
        chrome: 'readonly',
      },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-console': 'off',
      eqeqeq: ['error', 'smart'],
      'prefer-const': 'error',
    },
  },
  {
    // The content script cannot use ES module imports (static content scripts
    // are injected as classic scripts), so it is authored as an IIFE.
    files: ['src/content/**/*.js'],
    languageOptions: { sourceType: 'script' },
  },
  {
    // Build/packaging scripts run in Node, not the browser.
    files: ['scripts/**/*.{js,mjs}'],
    languageOptions: { globals: { ...globals.node } },
  },
];
