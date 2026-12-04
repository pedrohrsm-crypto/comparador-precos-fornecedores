// Frente marca (#15): ajustes vindos das revisões do PR #10 e do PR #11 no agrupamento.
import { describe, expect, it } from 'vitest'
import { agrupar, especificacao, termos, type OfertaBase } from '@/lib/comparacao'

let proximoId = 1
function oferta(nome: string, categoria = 'Embalagens'): OfertaBase {
  const id = proximoId++
  return { id, nome, categoria, precoCentavos: 1000, estoque: 1, fornecedorId: id }
}
const juntos = (...nomes: string[]) => expect(agrupar(nomes.map((n) => oferta(n)))).toHaveLength(1)
const separados = (...nomes: string[]) => expect(agrupar(nomes.map((n) => oferta(n)))).toHaveLength(nomes.length)

describe('unidade do bloco AxBxC', () => {
  it('30x20x15 cm × 30x20x15 mm não agrupa', () => {
    separados('Caixa de papelão Caixalta 30x20x15 cm pct 25', 'Caixa de papelão Caixalta 30x20x15 mm pct 25')
    separados('Caixa papelão Caixalta 30 x 20 x 15 cm', 'Caixa papelão Caixalta 30 x 20 x 15 mm')
  })

  it('cm × mm converte: 30x20x15 cm = 300x200x150 mm; 1,30 m x 100 m = 1300x100000 mm', () => {
    juntos('Caixa de papelão Caixalta 30x20x15 cm pct 25', 'Caixa de papelão Caixalta 300x200x150 mm pct 25')
    juntos('Plástico bolha Caixalta 1,30 m x 100 m', 'Plástico bolha Caixalta 130 cm x 10000 cm')
  })

  it('bloco sem unidade agrupa com o de unidade se, lido em mm, cm ou m, der a mesma medida', () => {
    juntos('CAIXA PAPELAO CAIXALTA 30X20X15 C/25', 'Caixa de papelão Caixalta 30x20x15 cm pct 25')
    separados('CAIXA PAPELAO CAIXALTA 30X20X16 C/25', 'Caixa de papelão Caixalta 30x20x15 cm pct 25')
  })

  it('o bloco sem unidade não vira ponte entre cm e mm', () => {
    const grupos = agrupar([
      oferta('Caixa papelão Caixalta 30x20x15 cm'),
      oferta('Caixa papelão Caixalta 30x20x15'),
      oferta('Caixa papelão Caixalta 30x20x15 mm'),
    ])
    expect(grupos).toHaveLength(2)
  })
})

describe('o "m" que sobra do bloco', () => {
  it('1,30 m x 100 m não vira o atributo tamanho:m', () => {
    expect(especificacao(termos('Plástico bolha Caixalta 1,30 m x 100 m')).atributos).toEqual([])
    expect(especificacao(termos('Rolo plástico bolha Caixalta 1,3 m x 100 m')).atributos).toEqual([])
    expect(termos('Plástico bolha Caixalta 1,30 m x 100 m')).not.toContain('m')
  })

  it('o tamanho M de verdade continua sendo atributo', () => {
    expect(especificacao(termos('Camiseta básica M azul')).atributos).toEqual(['cor:azul', 'tamanho:m'])
  })
})

describe('desempenho: caso adversarial com nomes distintos', () => {
  /** Mediana de 3 rodadas, em ms. */
  const mediana = (fn: () => void) => {
    const tempos = [0, 1, 2].map(() => {
      const inicio = performance.now()
      fn()
      return performance.now() - inicio
    })
    return tempos.sort((a, b) => a - b)[1]!
  }

  /** "a", "b", …, "z", "ba", "bb"…: palavra sem número, diferente para cada i. */
  const palavra = (i: number): string => (i < 26 ? '' : palavra(Math.floor(i / 26) - 1)) + String.fromCharCode(97 + (i % 26))

  it('500 nomes distintos numa categoria, capacidades misturadas e nomes sem capacidade: mediana < 500 ms', () => {
    // Nenhum nome se repete (a memória por par de nomes não ajuda), todos parecidos entre si (todo par
    // passa pela regra dura e pela nota) e um terço sem capacidade (compatível com todos).
    const capacidades = ['128GB', '', '256GB', '64GB', '', '512GB']
    const ofertas: OfertaBase[] = Array.from({ length: 500 }, (_, i) => ({
      id: i + 1,
      nome: `Smartphone Nebula X10 linha ${palavra(i)} ${capacidades[i % capacidades.length]} Preto`,
      categoria: 'Eletrônicos',
      precoCentavos: 100000 + i,
      estoque: 1,
      fornecedorId: (i % 6) + 1,
    }))
    expect(new Set(ofertas.map((o) => o.nome)).size).toBe(500)

    let grupos: ReturnType<typeof agrupar> = []
    const ms = mediana(() => {
      grupos = agrupar(ofertas)
    })
    for (const g of grupos) {
      const comCapacidade = new Set(g.ofertas.map((o) => /\d+GB/.exec(o.nome)?.[0]).filter(Boolean))
      expect(comCapacidade.size, g.nome).toBeLessThanOrEqual(1)
    }
    console.info(`agrupamento adversarial, 500 nomes distintos: mediana ${ms.toFixed(1)} ms`)
    expect(ms).toBeLessThan(500)
  })
})

describe('nós por assinatura (achado do code-review da frente)', () => {
  it('nomes repetidos agrupam sem quebrar, com nome parecido depois deles', () => {
    const grupos = agrupar(['Caneta Azul', 'Caneta Azul', 'Caneta Azul', 'Caneta Azull'].map((n) => oferta(n, 'Papelaria')))
    expect(grupos).toHaveLength(1)
    expect(grupos[0]!.ofertas).toHaveLength(4)
  })

  it('nome sem termo útil repetido não agrupa nem quebra', () => {
    const grupos = agrupar(['---', '---', 'Caneta Azul', 'Caneta Azul', '...'].map((n) => oferta(n, 'Papelaria')))
    expect(grupos.map((g) => g.ofertas.length).sort()).toEqual([1, 1, 1, 2])
  })
})

describe('mais variantes do bloco AxBxC', () => {
  it('unidade colada ao bloco é reconhecida como a separada ("30x20x15metros" = "30x20x15 metros")', () => {
    expect(especificacao(termos('Caixa 30x20x15metros')).medidas).toEqual(especificacao(termos('Caixa 30x20x15 metros')).medidas)
    separados('Caixa Caixalta 30x20x15metros', 'Caixa Caixalta 30x20x15 cm')
  })

  it('unidade em cada lado ("30cm x 20cm x 15cm") é o mesmo bloco que "30x20x15 cm"', () => {
    expect(especificacao(termos('Caixa 30cm x 20cm x 15cm')).medidas).toEqual(['dimensoes:mm:300x200x150'])
    juntos('Caixa Caixalta 30cm x 20cm x 15cm', 'Caixa Caixalta 30x20x15 cm')
  })
})

describe('blocos AxBxC: casamento completo, não guloso', () => {
  it('[1x2 sem unidade, 10x20 mm] casa com [10x20 mm, 1x2 mm]', () => {
    juntos('Kit Caixalta 1x2 e 10x20 mm', 'Kit Caixalta 10x20 mm e 1x2 mm')
  })
})
