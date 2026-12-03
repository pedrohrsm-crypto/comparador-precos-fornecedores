import { describe, expect, it } from 'vitest'
import { OFERTAS, PARES_QUASE_IGUAIS } from '../db/seed/dados'
import { agrupar, ehMenorPreco, type OfertaBase } from '@/lib/comparacao'

type Oferta = OfertaBase & { produto?: string }

let proximoId = 1
function oferta(nome: string, extra: Partial<Oferta> = {}): Oferta {
  const id = proximoId++
  return { id, nome, categoria: 'Eletrônicos', precoCentavos: 1000, estoque: 1, fornecedorId: id, ...extra }
}

/** O seed com id na ordem do arquivo (o mesmo que o banco dá ao semear). */
const SEED: Oferta[] = OFERTAS.map((o, i) => ({ ...o, id: i + 1 }))

const nomesDoGrupoDe = (grupos: ReturnType<typeof agrupar<Oferta>>, nome: string) =>
  grupos
    .find((g) => g.ofertas.some((o) => o.nome === nome))!
    .ofertas.map((o) => o.nome)
    .sort()

describe('agrupar: positivos', () => {
  it('as 4 grafias do "Nébula X10 128GB" do seed ficam juntas e sozinhas', () => {
    const grupos = agrupar(SEED)
    const esperado = OFERTAS.filter((o) => o.produto === 'nebula-x10-128gb-preto')
      .map((o) => o.nome)
      .sort()
    expect(esperado).toHaveLength(4)
    expect(nomesDoGrupoDe(grupos, 'NEBULA X-10 128GB PRETO')).toEqual(esperado)
  })

  it('cada grupo do seed é exatamente um produto do gabarito', () => {
    const grupos = agrupar(SEED)
    const produtos = new Set(OFERTAS.map((o) => o.produto))
    expect(grupos).toHaveLength(produtos.size)
    for (const grupo of grupos) {
      const doGrupo = new Set(grupo.ofertas.map((o) => o.produto))
      expect([...doGrupo], grupo.nome).toHaveLength(1)
      const [produto] = doGrupo
      expect(grupo.ofertas.length, grupo.nome).toBe(OFERTAS.filter((o) => o.produto === produto).length)
    }
  })

  it('tolera erro de digitação na marca ("Nebula" × "Nébula" × "Nebla")', () => {
    const grupos = agrupar([
      oferta('Smartphone Nébula X10 128GB Preto'),
      oferta('Celular Nebula X10 128 GB - preto'),
      oferta('Smartphone Nebla X10 128GB Preto'),
    ])
    expect(grupos).toHaveLength(1)
  })
})

describe('agrupar: negativos obrigatórios (issue #2)', () => {
  const separados = (a: Oferta, b: Oferta) => {
    const grupos = agrupar([a, b])
    expect(grupos, `${a.nome} × ${b.nome}`).toHaveLength(2)
  }

  it('128GB × 256GB', () => separados(oferta('Smartphone Nebula X10 128GB Preto'), oferta('Smartphone Nebula X10 256GB Preto')))
  it('X10 × X11', () => separados(oferta('Smartphone Nebula X10 128GB Preto'), oferta('Smartphone Nebula X11 128GB Preto')))
  it('110V × 220V', () =>
    separados(oferta('Furadeira Ferrozzo FI-650 650W 110V'), oferta('Furadeira Ferrozzo FI-650 650W 220V')))
  it('500 ml × 1 L', () => separados(oferta('Detergente Brilhax neutro 500 ml'), oferta('Detergente Brilhax neutro 1 L')))

  it('mesmo nome em categorias diferentes', () =>
    separados(
      oferta('Fita adesiva Caixalta 48 mm', { categoria: 'Embalagens' }),
      oferta('Fita adesiva Caixalta 48 mm', { categoria: 'Escritório' }),
    ))

  it('nome parecido em categorias diferentes', () =>
    separados(
      oferta('Caderno Folhavera 96 folhas', { categoria: 'Papelaria' }),
      oferta('Pasta Folhavera 96 folhas', { categoria: 'Escritório' }),
    ))

  it('produtos diferentes da mesma categoria, sem número em comum', () =>
    separados(oferta('Mouse sem fio Kordel M3 preto'), oferta('Fone Bluetooth Auritmo B20 Branco')))

  it('todos os pares "quase iguais" do seed ficam em grupos diferentes', () => {
    const grupos = agrupar(SEED)
    const grupoDe = new Map<string, Set<number>>()
    grupos.forEach((g, i) => {
      for (const o of g.ofertas) {
        const conjunto = grupoDe.get(o.produto!) ?? new Set<number>()
        conjunto.add(i)
        grupoDe.set(o.produto!, conjunto)
      }
    })
    for (const par of PARES_QUASE_IGUAIS) {
      const a = grupoDe.get(par.a)!
      const b = grupoDe.get(par.b)!
      expect([...a].filter((g) => b.has(g)), par.diferenca).toEqual([])
    }
  })

  it('um nome sem capacidade não serve de ponte entre 128GB e 256GB', () => {
    const grupos = agrupar([
      oferta('Smartphone Nebula X10 128GB Preto'),
      oferta('Smartphone Nebula X10 Preto'),
      oferta('Smartphone Nebula X10 256GB Preto'),
    ])
    for (const g of grupos) {
      const nomes = g.ofertas.map((o) => o.nome).join(' | ')
      expect(nomes.includes('128GB') && nomes.includes('256GB'), nomes).toBe(false)
    }
  })
})

describe('agrupar: ordem e números do grupo', () => {
  const grupo = () =>
    agrupar([
      oferta('Smartphone Nebula X10 128GB', { precoCentavos: 200000, estoque: 3 }),
      oferta('Celular Nebula X10 128 GB', { precoCentavos: 180000, estoque: 0 }),
      oferta('NEBULA X-10 128GB', { precoCentavos: 190000, estoque: 2 }),
      oferta('Smartphone Nebula X10 (128GB)', { precoCentavos: 190000, estoque: 9 }),
      oferta('Smartphone Nébula X10 128GB', { precoCentavos: 210000, estoque: 1, fornecedorId: 1 }),
    ])

  it('com estoque primeiro, preço crescente; empate pelo maior estoque; sem estoque no fim', () => {
    const [g] = grupo()
    expect(g!.ofertas.map((o) => [o.precoCentavos, o.estoque])).toEqual([
      [190000, 9],
      [190000, 2],
      [200000, 3],
      [210000, 1],
      [180000, 0],
    ])
  })

  it('menor e maior preço só entre as com estoque; diferença em % do maior', () => {
    const [g] = grupo()
    expect(g!.menorPrecoCentavos).toBe(190000)
    expect(g!.maiorPrecoCentavos).toBe(210000)
    expect(g!.diferencaPercentual).toBe(10) // (210000 − 190000) / 210000 = 9,5% → 10
    expect(g!.fornecedores).toBe(5)
  })

  it('grupo todo sem estoque usa todas as ofertas para menor e maior', () => {
    const [g] = agrupar([
      oferta('Trena Ferrozzo 5m', { precoCentavos: 3000, estoque: 0 }),
      oferta('TRENA FERROZZO 5M', { precoCentavos: 2500, estoque: 0 }),
    ])
    expect([g!.menorPrecoCentavos, g!.maiorPrecoCentavos, g!.diferencaPercentual]).toEqual([2500, 3000, 17])
  })

  it('destaque de menor preço: empate destaca todas; sem estoque só se o grupo todo estiver sem', () => {
    const [g] = agrupar([
      oferta('Trena Ferrozzo 5m', { precoCentavos: 2500, estoque: 4 }),
      oferta('TRENA FERROZZO 5M', { precoCentavos: 2500, estoque: 1 }),
      oferta('Trena Ferrozzo 5 m', { precoCentavos: 2000, estoque: 0 }),
      oferta('Trena Ferrozzo 5 metros', { precoCentavos: 2900, estoque: 2 }),
      oferta('Trena emborrachada Ferrozzo 5m', { precoCentavos: 2500, estoque: 0 }),
    ])
    expect(g!.ofertas.map((o) => [o.precoCentavos, o.estoque, ehMenorPreco(g!, o)])).toEqual([
      [2500, 4, true],
      [2500, 1, true],
      [2900, 2, false],
      [2000, 0, false],
      [2500, 0, false],
    ])
    const [semNada] = agrupar([
      oferta('Trena Ferrozzo 5m', { precoCentavos: 2500, estoque: 0 }),
      oferta('TRENA FERROZZO 5M', { precoCentavos: 2000, estoque: 0 }),
    ])
    expect(semNada!.ofertas.map((o) => ehMenorPreco(semNada!, o))).toEqual([true, false])
  })

  it('nome representativo: a forma mais frequente, legível (não tudo em maiúsculas), a mais curta', () => {
    const [g] = agrupar([
      oferta('NEBULA X10 128GB'),
      oferta('Smartphone Nébula X10 128GB Preto'),
      oferta('Celular Nebula X10 128 GB - preto'),
      oferta('SMARTPHONE NEBULA X10 128GB PRETO'),
    ])
    expect(g!.nome).toBe('Celular Nebula X10 128 GB - preto')
  })

  it('grupos com mais fornecedores primeiro', () => {
    const grupos = agrupar(SEED)
    const contagem = grupos.map((g) => g.fornecedores)
    expect(contagem).toEqual([...contagem].sort((a, b) => b - a))
    expect(grupos[0]!.fornecedores).toBe(5)
  })
})

describe('agrupar: determinismo e limites', () => {
  it('mesma entrada, em qualquer ordem, dá os mesmos grupos na mesma ordem', () => {
    const primeira = agrupar(SEED)
    const embaralhada = [...SEED].sort((a, b) => ((a.id * 7919) % 101) - ((b.id * 7919) % 101))
    expect(embaralhada.map((o) => o.id)).not.toEqual(SEED.map((o) => o.id))
    expect(agrupar(embaralhada)).toEqual(primeira)
    expect(agrupar([...SEED].reverse())).toEqual(primeira)
  })

  it('recusa id repetido e limiar fora de 0 a 1', () => {
    const a = oferta('Trena Ferrozzo 5m')
    expect(() => agrupar([a, { ...a }])).toThrow(/repetida/)
    expect(() => agrupar([a], { limiar: 1.5 })).toThrow(RangeError)
    expect(() => agrupar([a], { limiar: Number.NaN })).toThrow(RangeError)
  })

  it('lista vazia dá nenhum grupo', () => {
    expect(agrupar([])).toEqual([])
  })

  it('500 ofertas sintéticas agrupam em menos de 500 ms', () => {
    const sinteticas: Oferta[] = []
    for (let lote = 0; sinteticas.length < 500; lote++) {
      for (const o of OFERTAS) {
        if (sinteticas.length === 500) break
        // Mesmo produto escrito por outro fornecedor, com sufixo sem número: todo par da categoria é pontuado.
        const sufixo = `lote${String.fromCharCode(98 + lote)}`
        sinteticas.push({ ...o, id: sinteticas.length + 1, nome: `${o.nome} ${sufixo}`, fornecedorId: lote + 1 })
      }
    }
    const inicio = performance.now()
    const grupos = agrupar(sinteticas)
    const ms = performance.now() - inicio
    expect(grupos).toHaveLength(new Set(OFERTAS.map((o) => o.produto)).size)
    expect(ms).toBeLessThan(500)
  })
})
