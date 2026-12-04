import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const MENSAGEM_8_5 =
  'Tabela com chave string consultada com texto externo: use Map, ou Object.hasOwn antes de ler (04 8.5).'
const RECORD_DE_STRING = "TSTypeReference[typeName.name='Record'][typeArguments.params.0.type='TSStringKeyword']"

/** Variantes da mesma classe de defeito (04 8.5); o canário em tests/lint-guarda.test.ts prova cada uma. */
const TABELA_COM_CHAVE_STRING = [
  // const T: Record<string, X> = { ... }
  { selector: `VariableDeclarator[init.type='ObjectExpression'] > Identifier > TSTypeAnnotation > ${RECORD_DE_STRING}`, message: MENSAGEM_8_5 },
  // { ... } satisfies Record<string, X>   e   { ... } as Record<string, X>
  { selector: `:matches(TSSatisfiesExpression, TSAsExpression)[expression.type='ObjectExpression'] > ${RECORD_DE_STRING}`, message: MENSAGEM_8_5 },
  // { [chave: string]: X }, em qualquer lugar (anotação, alias de tipo, interface)
  { selector: 'TSIndexSignature > Identifier > TSTypeAnnotation > TSStringKeyword', message: MENSAGEM_8_5 },
]

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Catálogo de erros 04, 8.5, em todo o código: tabela com chave `string` montada de objeto literal
    // é consultada com texto externo (URL, CSV, formulário) e a busca percorre o protótipo
    // ("constructor", "__proto__"). Use Map, ou Object.hasOwn antes de ler.
    files: ['src/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...TABELA_COM_CHAVE_STRING] },
  },
  {
    // Reincidência no PR #10: em src/lib/comparacao/** nenhuma tabela é objeto (nem `Record` de chave
    // literal, nem `Object.fromEntries`), porque todas são consultadas com termos do nome do produto.
    files: ['src/lib/comparacao/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...TABELA_COM_CHAVE_STRING,
        {
          selector: "TSTypeReference[typeName.name='Record']",
          message: 'Tabela consultada com texto externo: use Map (04 8.5), não Record/objeto literal.',
        },
        {
          selector: "CallExpression[callee.object.name='Object'][callee.property.name='fromEntries']",
          message: 'Tabela consultada com texto externo: use new Map(pares) (04 8.5), não Object.fromEntries.',
        },
        {
          selector: 'TSIndexSignature',
          message: 'Tabela consultada com texto externo: use Map (04 8.5), não assinatura de índice.',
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
