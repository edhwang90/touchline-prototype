import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const servicesOnly = 'Only services (and src/lib) talk to Supabase or axios. Go through a query hook.';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'storybook-static',
      'coverage',
      'supabase/functions',
      'src/types/database.types.ts',
    ],
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-explicit-any': 'error',
      'func-style': ['error', 'expression'],
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='style']",
          message: 'Use a kebab-case className and SCSS instead of inline styles.',
        },
        {
          selector: 'VariableDeclarator > FunctionExpression',
          message: 'Use an arrow function: `const name = (...) => { ... };`.',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'axios', message: servicesOnly },
            { name: '@supabase/supabase-js', message: servicesOnly },
            { name: '@/lib/supabase', message: servicesOnly },
            { name: '@/lib/axios', message: servicesOnly },
          ],
        },
      ],
    },
  },
  {
    files: ['src/lib/**', 'src/**/services/**', 'src/types/**'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: ['src/test/**', '**/*.test.{ts,tsx}', '**/*.stories.tsx', '.storybook/**'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
);
