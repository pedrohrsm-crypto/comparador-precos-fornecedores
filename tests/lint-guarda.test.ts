// Canário da guarda de lint do 04 8.5 (eslint.config.mjs): cada variante de tabela com chave string
// consultada com texto externo precisa ser barrada, e as formas seguras precisam passar.
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint({ cwd: process.cwd() })

/** Mensagens da guarda (só `no-restricted-syntax`) para um trecho como se estivesse em `arquivo`. */
async function barrado(codigo: string, arquivo: string): Promise<number> {
  const [resultado] = await eslint.lintText(codigo, { filePath: arquivo })
  return resultado!.messages.filter((m) => m.ruleId === 'no-restricted-syntax').length
}

const FORA = 'src/lib/ofertas/canario.ts'
const COMPARACAO = 'src/lib/comparacao/canario.ts'
const TELA = 'src/app/fornecedor/canario.tsx'

describe('guarda 04 8.5: tabela com chave string', () => {
  it.each([
    ['Record<string, …> de objeto literal', 'export const T: Record<string, string> = { a: "b" }\n', FORA],
    ['assinatura de índice na anotação', 'export const T: { [chave: string]: string } = { a: "b" }\n', FORA],
    ['assinatura de índice num alias de tipo', 'export type Tabela = { [chave: string]: number }\n', FORA],
    ['assinatura de índice numa interface', 'export interface Tabela { [chave: string]: number }\n', TELA],
    ['satisfies Record<string, …>', 'export const T = { a: 1 } satisfies Record<string, number>\n', FORA],
    ['as Record<string, …>', 'export const T = { a: 1 } as Record<string, number>\n', TELA],
    ['assinatura de índice em src/lib/comparacao', 'export type T = { [k: string]: number }\n', COMPARACAO],
    ['Readonly<Record<string, …>> de objeto literal', 'export const T: Readonly<Record<string, string>> = { a: "b" }\n', FORA],
    ['Partial<Record<string, …>> de objeto literal', 'export const T: Partial<Record<string, number>> = { a: 1 }\n', TELA],
    ['alias de tipo Record<string, …>', 'export type Tabela = Record<string, number>\n', FORA],
    ['alias de tipo Readonly<Record<string, …>>', 'export type Tabela = Readonly<Record<string, number>>\n', TELA],
    ['satisfies Readonly<Record<string, …>>', 'export const T = { a: 1 } satisfies Readonly<Record<string, number>>\n', FORA],
    [
      'consulta com chave forçada por keyof typeof',
      'const T = { a: 1 }\nexport const ler = (k: string) => T[k as keyof typeof T]\n',
      TELA,
    ],
  ])('barra %s', async (_, codigo, arquivo) => {
    expect(await barrado(codigo, arquivo)).toBeGreaterThan(0)
  })

  it.each([
    ['Map', 'export const T = new Map([["a", "b"]])\n', FORA],
    ['Record de chave literal fora da comparação', 'export const T: Record<"a" | "b", string> = { a: "", b: "" }\n', TELA],
    ['parâmetro Record<string, …> (não é tabela literal)', 'export const f = (env: Record<string, string | undefined>) => env\n', FORA],
    ['Partial<Record> de chave literal num alias', 'type C = "a" | "b"\nexport type E = Partial<Record<C, string>>\n', FORA],
    ['keyof typeof fora de consulta', 'const T = { a: 1 }\nexport type Chave = keyof typeof T\n', FORA],
  ])('deixa passar %s', async (_, codigo, arquivo) => {
    expect(await barrado(codigo, arquivo)).toBe(0)
  })
})
