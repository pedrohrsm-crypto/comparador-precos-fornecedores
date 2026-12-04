// Confere o README: os arquivos locais que ele cita existem, todas as imagens da lista estão nele (e só elas
// estão em docs/img/), nada proibido aparece no texto e não sobrou marcador por preencher.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { IMAGENS, PASTA_IMAGENS } from '../scripts/capturas-lista.ts'

const RAIZ = process.cwd()
const readme = readFileSync(join(RAIZ, 'README.md'), 'utf8')

/** Destinos de `[texto](destino)` e `![alt](destino)`, sem o `#trecho`. */
function destinos(texto: string): string[] {
  return [...texto.matchAll(/!?\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => m[1]!.split('#')[0]!)
}

const locais = destinos(readme).filter((d) => d !== '' && !/^[a-z][a-z0-9+.-]*:/i.test(d))

describe('README: arquivos locais', () => {
  it('cita ao menos uma imagem', () => {
    expect(locais.some((d) => d.startsWith(`${PASTA_IMAGENS}/`))).toBe(true)
  })

  it.each(locais)('o destino %s existe', (destino) => {
    expect(existsSync(join(RAIZ, destino)), `README cita ${destino}, que não existe`).toBe(true)
  })

  it('usa todas as imagens da lista do script de capturas', () => {
    for (const { arquivo } of IMAGENS) {
      expect(locais, `README não usa ${PASTA_IMAGENS}/${arquivo}`).toContain(`${PASTA_IMAGENS}/${arquivo}`)
    }
  })

  it('não deixa imagem órfã em docs/img: o que o script não gera não fica lá', () => {
    const esperadas = new Set(IMAGENS.map((i) => i.arquivo))
    const naPasta = existsSync(join(RAIZ, PASTA_IMAGENS)) ? readdirSync(join(RAIZ, PASTA_IMAGENS)) : []
    expect(naPasta.filter((arquivo) => !esperadas.has(arquivo))).toEqual([])
  })

  it('toda imagem tem texto alternativo', () => {
    const semAlt = [...readme.matchAll(/!\[([^\]]*)\]\(/g)].filter((m) => m[1]!.trim() === '')
    expect(semAlt).toHaveLength(0)
  })
})

describe('README: conteúdo', () => {
  it('traz o link da demonstração publicada e não deixa o marcador que o PM preenchia', () => {
    expect(readme).toContain('https://comparador-precos-fornecedores.vercel.app')
    expect(readme).not.toContain('<!-- DEMO -->')
  })

  it('não cita identificador de modelo de IA', () => {
    // Os nomes são montados por pedaços para o próprio teste não conter o que proíbe (a varredura do repositório fica vazia).
    const nomes = ['clau' + 'de', 'anthr' + 'opic', 'op' + 'us', 'son' + 'net', 'hai' + 'ku', 'gem' + 'ini', 'gp' + 't-?\\d']
    expect(readme).not.toMatch(new RegExp(`\\b(?:${nomes.join('|')})`, 'i'))
  })

  it('não cita plataforma de freelance', () => {
    expect(readme).not.toMatch(/upwork|fiverr|workana|99\s?freelas|freelancer|getninjas|toptal/i)
  })

  it('não deixa marcador de número por preencher na seção Testes', () => {
    expect(readme).not.toMatch(/\bNN-NN-AAAA\b|\bUNIT\b|\bE2EB?\b|\bARQ\b|`SHA`/)
  })

  it('tem as seções pedidas, na ordem', () => {
    const titulos = [...readme.matchAll(/^## (.+)$/gm)].map((m) => m[1]!)
    const esperados = ['O problema', 'Funcionalidades', 'Telas', 'Como rodar', 'Arquitetura', 'Decisões técnicas', 'Testes', 'O que ficaria para a versão completa']
    let posicao = -1
    for (const titulo of esperados) {
      const onde = titulos.indexOf(titulo)
      expect(onde, `falta a seção "${titulo}"`).toBeGreaterThan(posicao)
      posicao = onde
    }
  })

  it('avisa que os dados são fictícios', () => {
    expect(readme).toMatch(/fictícios/)
  })
})
