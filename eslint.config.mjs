import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Catálogo de erros 04, 8.5 (reincidência no PR #10): tabela consultada com texto do fornecedor
    // não pode ser objeto literal, porque a busca percorre o protótipo ("constructor", "__proto__").
    files: ['src/lib/comparacao/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "TSTypeReference[typeName.name='Record']",
          message: 'Tabela consultada com texto externo: use Map (04 8.5), não Record/objeto literal.',
        },
        {
          selector: "CallExpression[callee.object.name='Object'][callee.property.name='fromEntries']",
          message: 'Tabela consultada com texto externo: use new Map(pares) (04 8.5), não Object.fromEntries.',
        },
      ],
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
  ]),
])
