import { FlatCompat } from '@eslint/eslintrc';

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

const config = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    // Targeted Google-TypeScript-style rules (consistency + type-safety).
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      eqeqeq: ['error', 'smart'],
    },
  },
  {
    ignores: ['.next/**', 'node_modules/**', 'coverage/**', 'data/**'],
  },
];

export default config;
