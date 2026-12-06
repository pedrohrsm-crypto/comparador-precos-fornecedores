// Frente marca (#15, decisão #14): marcas diferentes nunca agrupam; marca ausente segue a #13.
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { agrupar, type OfertaBase } from '@/lib/comparacao'
import { dicionarioDeMarcas, extrairMarca, normalizarMarca } from '@/lib/comparacao/marca'
import { diretorioMigrations } from '@/lib/db/caminho'
import { abrirBanco, prepararBanco } from '@/lib/db/migrar'
import { lerOfertas } from '@/lib/ofertas/leitura'

let db: DatabaseSync
beforeEach(() => {
  db = abrirBanco(':memory:')
  prepararBanco(db, diretorioMigrations(process.cwd()))
})
afterEach(() => db.close())

describe('lerOfertas e a marca', () => {
  it('com filtro de categoria, a marca vem do dicionário do catálogo inteiro', () => {
    // A única oferta com a marca Verdelar informada é de Papelaria; a de Limpeza não informou.
    db.prepare(
      `INSERT INTO ofertas (fornecedor_id, nome, marca, categoria, unidade, preco_centavos, estoque)
       VALUES (1, 'Bloco Verdelar 50 folhas', 'Verdelar', 'Papelaria', 'un', 500, 1),
              (2, 'Detergente Verdelar neutro 500 mL', NULL, 'Limpeza', 'un', 235, 1)`,
    ).run()
    const limpeza = lerOfertas(db, { categoria: 'Limpeza' })
    const detergente = limpeza.find((o) => o.nome === 'Detergente Verdelar neutro 500 mL')
    // A marca informada fica como o fornecedor deixou (nula); a achada no nome vai em campo próprio.
    expect(detergente).toMatchObject({ marca: null, marcaDoNome: 'verdelar' })
    const doDetergente = agrupar(limpeza).find((g) => g.ofertas.some((o) => o.nome.includes('Verdelar')))
    expect(doDetergente?.ofertas.map((o) => o.nome)).toEqual(['Detergente Verdelar neutro 500 mL'])
  })
})

// ------------------------------------------------------------ regra dura (módulo puro)
let proximoId = 1
function oferta(nome: string, marca?: string | null, extra: Partial<OfertaBase> = {}): OfertaBase {
  const id = proximoId++
  return { id, nome, marca, categoria: 'Limpeza', precoCentavos: 100, estoque: 1, fornecedorId: id, ...extra }
}
const juntos = (...ofertas: OfertaBase[]) => expect(agrupar(ofertas)).toHaveLength(1)
const separados = (...ofertas: OfertaBase[]) => expect(agrupar(ofertas)).toHaveLength(ofertas.length)

describe('regra dura da marca', () => {
  it('negativo: marcas informadas diferentes nunca agrupam, mesmo com o nome igual', () => {
    separados(oferta('Detergente neutro 500 ml', 'Brilhax'), oferta('Detergente neutro 500 ml', 'Verdelar'))
  })

  it('negativo: a marca achada no nome barra quem tem outra marca informada', () => {
    // A esponja põe "Verdelar" no dicionário; o detergente Verdelar não informou a marca.
    separados(
      oferta('Detergente Brilhax neutro 500 ml', 'Brilhax'),
      oferta('Detergente Verdelar neutro 500 mL'),
      oferta('Esponja multiuso pacote com 3', 'Verdelar'),
    )
    separados(oferta('Café torrado e moído Trevilha 500 g', 'Trevilha'), oferta('Café torrado e moído Sabora 500 g', 'Sabora'))
  })

  it('positivo: a mesma marca, com caixa, acento e pontuação diferentes, agrupa', () => {
    juntos(oferta('Arroz tipo 1 5 kg', 'Grão Serrano'), oferta('ARROZ T1 5KG', 'GRAO-SERRANO'), oferta('Arroz tipo 1 5kg', 'grão serrano'))
  })

  it('positivo: marca ausente agrupa com a informada (decisão #13)', () => {
    juntos(oferta('Detergente neutro 500 ml', 'Brilhax'), oferta('Detergente neutro 500 ml'))
    juntos(oferta('Detergente neutro 500 ml', 'Brilhax'), oferta('Detergente neutro 500 ml', '  '))
  })

  it('a ausência não vira ponte entre duas marcas', () => {
    const grupos = agrupar([
      oferta('Detergente neutro 500 ml', 'Brilhax'),
      oferta('Detergente neutro 500 ml'),
      oferta('Detergente neutro 500 ml', 'Verdelar'),
    ])
    expect(grupos).toHaveLength(2)
  })

  it('marcasConhecidas: o dicionário pode vir de fora das ofertas', () => {
    const a = oferta('Detergente Brilhax neutro 500 ml', 'Brilhax')
    const b = oferta('Detergente Verdelar neutro 500 ml')
    expect(agrupar([a, b])).toHaveLength(1) // Verdelar desconhecida: segue a #13
    expect(agrupar([a, b], { marcasConhecidas: ['Verdelar'] })).toHaveLength(2)
  })
})

describe('normalizarMarca e extrairMarca', () => {
  it('normaliza caixa, acento e pontuação; vazio vira null', () => {
    expect(normalizarMarca('  Grão-Serrano ')).toBe('grao serrano')
    expect(normalizarMarca('KÁVORA')).toBe('kavora')
    expect(normalizarMarca(' -- ')).toBeNull()
    expect(normalizarMarca(null)).toBeNull()
    expect(normalizarMarca(undefined)).toBeNull()
  })

  it('acha a marca no nome, palavra por palavra, preferindo a mais longa', () => {
    const dicionario = dicionarioDeMarcas(['Alta', 'Campina Alta', 'Traço Fino', null, 'Kordel'])
    expect(extrairMarca('Óleo de soja Campina Alta 900 ml', dicionario)).toBe('campina alta')
    expect(extrairMarca('CANETA TRACO FINO AZUL', dicionario)).toBe('traco fino')
    expect(extrairMarca('Mouse Kordelix M3', dicionario)).toBeNull()
    expect(extrairMarca('Mouse sem fio M3', dicionario)).toBeNull()
    expect(extrairMarca('Qualquer nome', dicionarioDeMarcas([]))).toBeNull()
  })

  it('duas marcas do mesmo tamanho no nome: ambíguo, nenhuma é escolhida', () => {
    const dicionario = dicionarioDeMarcas(['Pro', 'Sonora', 'Campina Alta'])
    expect(extrairMarca('Fone Pro Sonora', dicionario)).toBeNull()
    expect(extrairMarca('Óleo Campina Alta Pro', dicionario)).toBe('campina alta')
    expect(extrairMarca('Fone Sonora Sonora', dicionario)).toBe('sonora')
  })

  it('nome com palavra que coincide com propriedade de objeto não quebra (04 8.5)', () => {
    const dicionario = dicionarioDeMarcas(['Kordel'])
    expect(extrairMarca('Kit constructor __proto__ toString', dicionario)).toBeNull()
    expect(extrairMarca('Kit Constructor', dicionarioDeMarcas(['constructor']))).toBe('constructor')
  })
})

describe('achados do segundo code-review', () => {
  it('a marca ambígua no catálogo inteiro não vira marca única com o filtro', () => {
    // "Pro" só existe fora do filtro; dentro dele há uma oferta Sonora (outro produto) e uma Kordel.
    db.prepare(
      `INSERT INTO ofertas (fornecedor_id, nome, marca, categoria, unidade, preco_centavos, estoque)
       VALUES (1, 'Fone de ouvido Pro', 'Pro', 'Outros', 'un', 100, 1),
              (2, 'Cabo auxiliar Sonora', 'Sonora', 'Áudio', 'un', 100, 1),
              (3, 'Fone Pro Sonora', NULL, 'Áudio', 'un', 100, 1),
              (4, 'Fone Pro Sonora', 'Kordel', 'Áudio', 'un', 100, 1)`,
    ).run()
    const juntosNoGrupo = (ofertas: OfertaBase[]) =>
      agrupar(ofertas).find((g) => g.ofertas.some((o) => o.nome === 'Fone Pro Sonora'))?.ofertas.length
    // Sem filtro, a 3 é ambígua (Pro × Sonora), não tem marca e agrupa com a 4; com o filtro, igual.
    expect(juntosNoGrupo(lerOfertas(db))).toBe(2)
    expect(juntosNoGrupo(lerOfertas(db, { categoria: 'Áudio' }))).toBe(2)
  })

  it('marca sem letra nem dígito ("-", "®") conta como sem marca, também na leitura', () => {
    db.prepare(
      `INSERT INTO ofertas (fornecedor_id, nome, marca, categoria, unidade, preco_centavos, estoque)
       VALUES (1, 'Bloco Verdelar 50 folhas', 'Verdelar', 'Papelaria', 'un', 500, 1),
              (2, 'Detergente Verdelar neutro 500 mL', '-', 'Limpeza', 'un', 235, 1)`,
    ).run()
    const detergente = lerOfertas(db, { categoria: 'Limpeza' }).find((o) => o.nome.includes('Verdelar'))
    expect(detergente?.marcaDoNome).toBe('verdelar')
  })
})
