// Expo's shared ESLint rules (flat config). Run with `npm run lint` (= `npx expo lint`).
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'web-build/*', '.expo/*', 'node_modules/*'] },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // TypeScript already checks namespace members, and this rule can't follow `export *` into
      // the enums Expo packages declare in .d.ts files (typescript-eslint recommends it off for TS).
      'import/namespace': 'off',
    },
  },
  {
    // Supabase Edge Functions run on Deno, which loads `jsr:` / `npm:` specifiers itself.
    files: ['supabase/functions/**/*.ts'],
    rules: { 'import/no-unresolved': ['error', { ignore: ['^jsr:', '^npm:'] }] },
  },
  {
    // The service-worker template: the build script replaces this placeholder with the file list.
    files: ['scripts/sw.template.js'],
    languageOptions: { globals: { __PWA_FILES__: 'readonly' } },
  },
]);
