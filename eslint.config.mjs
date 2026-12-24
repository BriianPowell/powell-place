import js from '@eslint/js'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier/flat'
import importPlugin from 'eslint-plugin-import'

const { recommended: importRecommended, typescript: importTypeScript } =
  importPlugin.flatConfigs

const eslintConfig = [
  {
    ignores: [
      'node_modules',
      '.next',
      '.open-next',
      '.wrangler',
      'out',
      '.eslintrc.js',
      '.prettierrc.js',
      'next.config.ts',
      'next-env.d.ts',
    ],
  },
  ...nextVitals,
  js.configs.recommended,
  ...nextTypeScript,
  {
    files: ['**/*.{js,jsx,mjs,ts,tsx,mts,cts}'],
    // Next already registers the import plugin; reuse only the rules and settings.
    rules: { ...importRecommended.rules, ...importTypeScript.rules },
    settings: importTypeScript.settings,
  },
  prettier,
  {
    files: ['**/*.{js,jsx,mjs,ts,tsx,mts,cts}'],
    settings: {
      'import/resolver': {
        typescript: {
          project: './tsconfig.json',
        },
      },
    },
    rules: {
      'no-console': 'warn',
      'prefer-template': 'error',
      'eol-last': ['error', 'always'],
      '@next/next/no-img-element': 'off',
      'sort-imports': [
        'error',
        {
          ignoreCase: true,
          ignoreDeclarationSort: true,
        },
      ],
      'import/order': [
        'error',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            'sibling',
            'parent',
            'index',
          ],
          pathGroups: [
            {
              pattern: 'react',
              group: 'external',
              position: 'before',
            },
            {
              pattern: 'react-dom',
              group: 'external',
              position: 'before',
            },
            {
              pattern: 'next',
              group: 'external',
              position: 'before',
            },
            {
              pattern: 'next/**',
              group: 'external',
              position: 'before',
            },
            {
              pattern: '@/**',
              group: 'internal',
            },
          ],
          pathGroupsExcludedImportTypes: ['builtin', 'external'],
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
        },
      ],
    },
  },
]

export default eslintConfig
