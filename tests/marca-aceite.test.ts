// Frente marca (#15): critério de aceite. Só usa APIs que já existiam antes da frente, para o mesmo
// arquivo poder rodar no código anterior e ser visto falhar (lá: detergente Verdelar × Brilhax e café
// Sabora × Trevilha).
import { readFileSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { OFERTAS } from '../db/seed/dados'
import type { UsuarioAcesso } from '@/lib/acesso'
import { agrupar, type OfertaBase } from '@/lib/comparacao'
import { lerCsvDeOfertas, type LinhaCsv } from '@/lib/csv/ofertas'
import { diretorioMigrations } from '@/lib/db/caminho'
import { abrirBanco, prepararBanco } from '@/lib/db/migrar'
import { aplicarImportacao } from '@/lib/ofertas/escrita'
import { lerOfertas } from '@/lib/ofertas/leitura'

// ------------------------------------------------------------ oráculo independente do algoritmo
// As marcas fictícias do seed e do CSV de exemplo, escritas à mão aqui. Cada nome traz exatamente uma.
const MARCAS_DO_ORACULO = [
  'kavora', 'auritmo', 'voltix', 'kordel', 'arquimem', 'folhavera', 'traco fino', 'brilhax', 'orvalha',
  'grao serrano', 'trevilha', 'campina alta', 'ferrozzo', 'caixalta', 'mesatec',
  'lumina', 'pratex', 'verdelar', 'sabora', 'ferralto', 'boxalta',
]
function marcaPeloOraculo(nome: string): string {
  const texto = ` ${nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `
  const achadas = MARCAS_DO_ORACULO.filter((m) => texto.includes(` ${m} `))
  if (achadas.length !== 1) throw new Error(`O oráculo achou ${achadas.length} marcas em "${nome}"`)
  return achadas[0]!
}

const bruno: UsuarioAcesso = { id: 3, papel: 'fornecedor', fornecedorId: 1 }
const carla: UsuarioAcesso = { id: 4, papel: 'fornecedor', fornecedorId: 2 }
const CSV_DE_EXEMPLO = readFileSync('public/exemplo-ofertas.csv', 'utf8')

function linhasDoCsv(texto: string): LinhaCsv[] {
  const leitura = lerCsvDeOfertas(texto)
  if (!leitura.ok) throw new Error(leitura.erro)
  return leitura.linhas
}

/** O mesmo CSV sem a coluna `marca` (o formato de antes da frente), se ele a tiver. */
function semColunaMarca(texto: string): string {
  const [cabecalho = '', ...linhas] = texto.trimEnd().split('\n')
  const colunas = cabecalho.split(';')
  const posicao = colunas.indexOf('marca')
  if (posicao === -1) return texto
  const tirar = (linha: string) => {
    // Os campos com aspas do exemplo não contêm ";" antes da coluna marca: basta dividir.
    const campos = linha.split(';')
    campos.splice(posicao, 1)
    return campos.join(';')
  }
  return [tirar(cabecalho), ...linhas.map(tirar)].join('\n')
}

function gruposMistos(ofertas: readonly OfertaBase[]) {
  return agrupar(ofertas)
    .filter((g) => new Set(g.ofertas.map((o) => marcaPeloOraculo(o.nome))).size > 1)
    .map((g) => g.ofertas.map((o) => o.nome).join(' + '))
}

let db: DatabaseSync
beforeEach(() => {
  db = abrirBanco(':memory:')
  prepararBanco(db, diretorioMigrations(process.cwd()))
})
afterEach(() => db.close())

describe('critério de aceite: seed + public/exemplo-ofertas.csv', () => {
  it('o oráculo reconhece a marca de todo nome do seed e do CSV', () => {
    for (const o of OFERTAS) marcaPeloOraculo(o.nome)
    for (const linha of linhasDoCsv(CSV_DE_EXEMPLO)) if (linha.ok) marcaPeloOraculo(linha.oferta.nome)
  })

  it('zero grupos mistos (antes da frente: detergente Verdelar × Brilhax e café Sabora × Trevilha)', () => {
    // Como no e2e: dois fornecedores importam o CSV de exemplo sobre o seed.
    expect(aplicarImportacao(db, bruno, linhasDoCsv(CSV_DE_EXEMPLO)).ok).toBe(true)
    expect(aplicarImportacao(db, carla, linhasDoCsv(CSV_DE_EXEMPLO)).ok).toBe(true)
    const ofertas = lerOfertas(db)
    expect(ofertas.length).toBe(OFERTAS.length + 2 * 15)
    expect(gruposMistos(ofertas)).toEqual([])
  })

  it('CSV sem a coluna marca: a marca já conhecida no catálogo é achada no nome', () => {
    // Bruno importa com a coluna (o catálogo passa a conhecer Verdelar e Sabora); Carla, sem ela.
    expect(aplicarImportacao(db, bruno, linhasDoCsv(CSV_DE_EXEMPLO)).ok).toBe(true)
    const antigo = linhasDoCsv(semColunaMarca(CSV_DE_EXEMPLO))
    expect(antigo.every((l) => l.ok && !('marca' in l.oferta))).toBe(true)
    expect(aplicarImportacao(db, carla, antigo).ok).toBe(true)
    expect(gruposMistos(lerOfertas(db))).toEqual([])
  })
})
