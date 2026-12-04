import type { DatabaseSync } from 'node:sqlite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { OFERTAS } from '../db/seed/dados'
import { enderecoSemFiltros, filtrarGruposPorBusca, lerConsulta, nomeCasaBusca, ordenarGrupos } from '@/lib/busca'
import { agrupar } from '@/lib/comparacao'
import { diretorioMigrations } from '@/lib/db/caminho'
import { abrirBanco, prepararBanco } from '@/lib/db/migrar'
import { listarUfs, lerWhatsapps } from '@/lib/fornecedores'
import { lerOfertas } from '@/lib/ofertas/leitura'

let db: DatabaseSync
let todas: ReturnType<typeof lerOfertas>
let grupos: ReturnType<typeof agrupar<ReturnType<typeof lerOfertas>[number]>>
beforeAll(() => {
  db = abrirBanco(':memory:')
  prepararBanco(db, diretorioMigrations(process.cwd()))
  // O seed não tem oferta sem estoque; estas quatro deixam cada filtro decidir algo (todas no fornecedor 1, SP, ou no 2, MG).
  const inserir = db.prepare(
    'INSERT INTO ofertas (fornecedor_id, nome, categoria, unidade, preco_centavos, estoque) VALUES (?, ?, ?, ?, ?, ?)',
  )
  inserir.run(1, 'Item de teste esgotado', 'Eletrônicos', 'un', 185000, 0)
  inserir.run(1, 'Item de teste de outra categoria', 'Informática', 'un', 190000, 3)
  inserir.run(2, 'Item de teste de outra UF', 'Eletrônicos', 'un', 190000, 3)
  inserir.run(1, 'Item de teste barato', 'Eletrônicos', 'un', 100000, 3)
  todas = lerOfertas(db)
  grupos = agrupar(todas)
})
afterAll(() => db.close())

const ids = (filtros: Parameters<typeof lerOfertas>[1]) => lerOfertas(db, filtros).map((o) => o.id)

describe('filtros combinados (lerOfertas)', () => {
  it('cada filtro sozinho restringe e o conjunto vazio devolve tudo', () => {
    expect(todas).toHaveLength(OFERTAS.length + 4)
    expect(lerOfertas(db, { categoria: 'Limpeza' }).every((o) => o.categoria === 'Limpeza')).toBe(true)
    expect(lerOfertas(db, { uf: 'MG' }).every((o) => o.uf === 'MG')).toBe(true)
    expect(lerOfertas(db, { soComEstoque: true }).every((o) => o.estoque > 0)).toBe(true)
    expect(lerOfertas(db, { soComEstoque: true })).toHaveLength(todas.length - 1)
    expect(lerOfertas(db, { soComEstoque: false })).toHaveLength(todas.length)
  })

  it('a faixa de preço inclui os limites', () => {
    const preco = todas[0]!.precoCentavos
    const exatas = todas.filter((o) => o.precoCentavos === preco).map((o) => o.id)
    expect(ids({ precoMinCentavos: preco, precoMaxCentavos: preco })).toEqual(exatas)
    expect(ids({ precoMinCentavos: preco + 1, precoMaxCentavos: preco })).toEqual([])
  })

  it('categoria + faixa + estoque + UF valem todos ao mesmo tempo', () => {
    const esperado = todas.filter(
      (o) => o.categoria === 'Eletrônicos' && o.precoCentavos >= 180000 && o.precoCentavos <= 200000 && o.estoque > 0 && o.uf === 'SP',
    )
    expect(esperado.length).toBeGreaterThan(0)
    const achadas = lerOfertas(db, {
      categoria: 'Eletrônicos',
      precoMinCentavos: 180000,
      precoMaxCentavos: 200000,
      soComEstoque: true,
      uf: 'SP',
    })
    expect(achadas.map((o) => o.id)).toEqual(esperado.map((o) => o.id))
    // Tirar qualquer um dos quatro filtros devolve mais ofertas: nenhum é decorativo.
    const completo = { categoria: 'Eletrônicos', precoMinCentavos: 180000, precoMaxCentavos: 200000, soComEstoque: true, uf: 'SP' }
    for (const chave of ['categoria', 'precoMinCentavos', 'precoMaxCentavos', 'soComEstoque', 'uf'] as const) {
      const resto: Partial<typeof completo> = { ...completo }
      delete resto[chave]
      expect(lerOfertas(db, resto).length, chave).toBeGreaterThan(achadas.length)
    }
  })

  it('o filtro de ids aceita lista vazia e devolve em ordem de id', () => {
    expect(ids({ ids: [] })).toEqual([])
    expect(ids({ ids: [todas[2]!.id, todas[0]!.id] })).toEqual([todas[0]!.id, todas[2]!.id])
  })

  it('o texto da categoria e da UF vai como parâmetro, nunca concatenado', () => {
    expect(ids({ categoria: "x' OR '1'='1" })).toEqual([])
    expect(ids({ uf: "SP' OR '1'='1" })).toEqual([])
  })

  it('lista as UFs dos fornecedores e os telefones fictícios', () => {
    expect(listarUfs(db)).toEqual(['GO', 'MG', 'PE', 'PR', 'RS', 'SP'])
    expect(lerWhatsapps(db).get(2)).toBe('5500900000002')
    expect(lerWhatsapps(db).size).toBe(6)
  })
})

describe('busca normalizada', () => {
  const achados = (q: string) => filtrarGruposPorBusca(grupos, lerConsulta({ q }).busca)
  const nomes = (q: string) => achados(q).flatMap((g) => g.ofertas.map((o) => o.nome))

  it('"nebula x10" acha as grafias com acento, hífen e maiúsculas', () => {
    expect(nomes('nebula x10')).toEqual(
      expect.arrayContaining(['Smartphone Nébula X10 128GB Preto', 'NEBULA X-10 128GB PRETO', 'Celular Nebula X10 128 GB - preto']),
    )
  })

  it('"celular nebula" acha "Smartphone Nébula": o sinônimo vem da normalização da comparação', () => {
    expect(nomes('celular nebula')).toContain('Smartphone Nébula X10 128GB Preto')
  })

  it('prefixo, ordem dos termos e acento na busca não atrapalham', () => {
    expect(achados('neb').length).toBeGreaterThan(0)
    expect(achados('X-10 NÉBULA').map((g) => g.chave)).toEqual(achados('nebula x10').map((g) => g.chave))
  })

  it('não acha o que não está: o modelo X11 não aparece em "nebula x10"', () => {
    expect(nomes('nebula x10').some((n) => /x-?11/i.test(n))).toBe(false)
    expect(achados('zzzz')).toEqual([])
  })

  it('o grupo achado vem inteiro, mesmo que um nome do grupo não traga o termo', () => {
    const grupo = achados('x-10 256gb')[0]!
    expect(grupo.ofertas.length).toBeGreaterThanOrEqual(3)
  })

  it('busca vazia (ou só de palavras sem sentido para a comparação) não filtra', () => {
    expect(achados('')).toHaveLength(grupos.length)
    expect(achados('   ')).toHaveLength(grupos.length)
  })

  it('o começo de uma palavra que a normalização reescreve ("celu") também acha', () => {
    expect(nomes('celu nebula')).toContain('Celular Nebula X10 128 GB - preto')
    expect(nomes('celular nebula')).toContain('Smartphone Nébula X10 128GB Preto')
    expect(achados('celu zzzz')).toEqual([])
  })

  it('nomeCasaBusca exige todos os termos', () => {
    expect(nomeCasaBusca(lerConsulta({ q: 'nebula x11' }).busca, 'Smartphone Nébula X10 128GB')).toBe(false)
    expect(nomeCasaBusca(lerConsulta({ q: 'nebula x10' }).busca, 'Smartphone Nébula X10 128GB')).toBe(true)
  })
})

describe('lerConsulta', () => {
  it('lê os filtros da URL e converte reais em centavos', () => {
    const c = lerConsulta({ q: ' nebula ', categoria: 'Eletrônicos', min: '1.500,00', max: '2000', uf: 'sp', estoque: '1', ordem: 'preco' })
    expect(c.filtros).toEqual({ categoria: 'Eletrônicos', precoMinCentavos: 150000, precoMaxCentavos: 200000, uf: 'SP', soComEstoque: true })
    expect(c.entrada).toMatchObject({ q: 'nebula', ordem: 'preco', soComEstoque: true })
    expect(c.temFiltro).toBe(true)
    expect(c.avisos).toEqual([])
  })

  it('ignora o que é inválido e explica', () => {
    const c = lerConsulta({ min: 'abc', max: '-3', uf: 'XYZ', ordem: '__proto__', estoque: 'sim' })
    expect(c.filtros).toEqual({})
    // Entrada inválida some do SQL, mas continua preenchida na URL: o "Limpar filtros" tem de aparecer.
    expect(c.temFiltro).toBe(true)
    expect(lerConsulta({ q: 'nebula' }).temFiltro).toBe(false)
    expect(c.entrada.ordem).toBe('fornecedores')
    expect(c.avisos).toHaveLength(3)
  })

  it('parâmetro repetido vale o primeiro; faixa invertida avisa', () => {
    expect(lerConsulta({ categoria: ['Limpeza', 'Papelaria'] }).filtros.categoria).toBe('Limpeza')
    expect(lerConsulta({ min: '10', max: '5' }).avisos.join(' ')).toMatch(/mínimo é maior/)
  })

  it('"Limpar filtros" mantém a busca e a ordem', () => {
    expect(enderecoSemFiltros(lerConsulta({ q: 'a b', categoria: 'X', ordem: 'economia' }).entrada)).toBe('/comparar?q=a+b&ordem=economia')
    expect(enderecoSemFiltros(lerConsulta({ categoria: 'X' }).entrada)).toBe('/comparar')
  })
})

describe('ordenarGrupos', () => {
  it('"mais fornecedores" é a ordem do agrupamento', () => {
    expect(ordenarGrupos(grupos, 'fornecedores').map((g) => g.chave)).toEqual(grupos.map((g) => g.chave))
  })
  it('"menor preço" põe o grupo mais barato primeiro, em ordem crescente', () => {
    const precos = ordenarGrupos(grupos, 'preco').map((g) => g.menorPrecoCentavos)
    expect(precos).toEqual([...precos].sort((a, b) => a - b))
    expect(precos[0]).toBe(Math.min(...grupos.map((g) => g.menorPrecoCentavos)))
  })
  it('"maior economia" põe a maior economia primeiro, em ordem decrescente', () => {
    const economias = ordenarGrupos(grupos, 'economia').map((g) => g.economiaCentavos)
    expect(economias).toEqual([...economias].sort((a, b) => b - a))
    expect(economias[0]).toBe(Math.max(...grupos.map((g) => g.economiaCentavos)))
  })
  it('não altera a lista recebida', () => {
    const antes = grupos.map((g) => g.chave)
    ordenarGrupos(grupos, 'economia')
    expect(grupos.map((g) => g.chave)).toEqual(antes)
  })
})
