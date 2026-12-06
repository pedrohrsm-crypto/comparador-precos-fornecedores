// Tokens de cor (guia visual): cada cor tem par no tema escuro, e cada par de texto/fundo declarado
// cumpre o contraste mínimo WCAG 2.x nos dois temas. Lê `src/app/globals.css`; não tem cor copiada aqui.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/app/globals.css', 'utf8')

/** Variáveis `--nome: valor;` de um bloco `:root`. */
function variaveis(bloco: string): Map<string, string> {
  return new Map([...bloco.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
}

const claro = variaveis(css.slice(css.indexOf(':root {'), css.indexOf('@media (prefers-color-scheme: dark)')))
const escuro = variaveis(css.slice(css.indexOf('@media (prefers-color-scheme: dark)'), css.indexOf('*,\n*::before')))

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

export function contraste(a: string, b: string): number {
  const [maior, menor] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (maior! + 0.05) / (menor! + 0.05)
}

/** [texto ou elemento, fundo, mínimo]: 4,5 para texto; 3 para elementos de interface (foco, contorno, selo de borda). */
const PARES: readonly (readonly [string, string, number])[] = [
  ['--cor-texto', '--cor-fundo', 4.5],
  ['--cor-texto', '--cor-superficie', 4.5],
  ['--cor-texto-suave', '--cor-fundo', 4.5],
  ['--cor-texto-suave', '--cor-superficie', 4.5],
  ['--cor-primaria', '--cor-fundo', 4.5],
  ['--cor-primaria', '--cor-superficie', 4.5],
  ['--cor-sobre-primaria', '--cor-primaria', 4.5],
  ['--cor-sobre-primaria', '--cor-primaria-hover', 4.5],
  ['--cor-sobre-marca-texto', '--cor-marca-texto', 4.5],
  ['--cor-aviso-texto', '--cor-aviso-fundo', 4.5],
  ['--cor-economia', '--cor-fundo', 4.5],
  ['--cor-economia', '--cor-superficie', 4.5],
  ['--cor-selo-texto', '--cor-selo-fundo', 4.5],
  ['--cor-texto', '--cor-destaque-fundo', 4.5],
  ['--cor-destaque-texto', '--cor-destaque-fundo', 4.5],
  ['--cor-economia', '--cor-destaque-fundo', 4.5], // a economia "− R$ X (Y%)" fica na linha de menor preço
  ['--cor-selo-fundo', '--cor-destaque-fundo', 3], // o selo "Menor preço" se destaca da linha
  ['--cor-erro', '--cor-fundo', 4.5],
  ['--cor-erro', '--cor-superficie', 4.5],
  ['--cor-contorno-campo', '--cor-superficie', 3],
  ['--cor-contorno-campo', '--cor-fundo', 3], // a busca do topo fica sobre o papel
  ['--cor-destaque-borda', '--cor-fundo', 3],
  ['--cor-foco', '--cor-fundo', 3],
]

describe('tokens de cor do guia visual', () => {
  it('toda cor do tema claro tem par no tema escuro, salvo as que valem nos dois', () => {
    const IGUAIS_NOS_DOIS = new Set(['--cor-marca-texto', '--cor-sobre-marca-texto'])
    const semPar = [...claro.keys()].filter((k) => k.startsWith('--cor-') && !escuro.has(k) && !IGUAIS_NOS_DOIS.has(k))
    expect(semPar).toEqual([])
  })

  it('o tema escuro não declara cor que o claro não tem', () => {
    const sobra = [...escuro.keys()].filter((k) => k.startsWith('--cor-') && !claro.has(k))
    expect(sobra).toEqual([])
  })

  for (const [tema, vars] of [
    ['claro', claro],
    ['escuro', new Map([...claro, ...escuro])],
  ] as const) {
    it.each(PARES)(`${tema}: %s sobre %s ≥ %d:1`, (fg, bg, minimo) => {
      const a = vars.get(fg)
      const b = vars.get(bg)
      expect(a, `${fg} sem valor`).toMatch(/^#[0-9a-f]{6}$/)
      expect(b, `${bg} sem valor`).toMatch(/^#[0-9a-f]{6}$/)
      expect(contraste(a!, b!)).toBeGreaterThanOrEqual(minimo)
    })
  }

  it('o âmbar nunca é texto no tema claro: sobre o papel ele falha (1,61:1)', () => {
    expect(contraste(claro.get('--cor-marca-texto')!, claro.get('--cor-fundo')!)).toBeLessThan(3)
  })
})
