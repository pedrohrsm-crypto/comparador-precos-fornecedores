import type { DatabaseSync } from 'node:sqlite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { CATEGORIAS, FORNECEDORES, OFERTAS, PARES_QUASE_IGUAIS, USUARIOS } from '../db/seed/dados'
import { diretorioMigrations } from '@/lib/db/caminho'
import { abrirBanco, prepararBanco } from '@/lib/db/migrar'

let db: DatabaseSync
beforeAll(() => {
  db = abrirBanco(':memory:')
  prepararBanco(db, diretorioMigrations(process.cwd()))
})
afterAll(() => db.close())

const contar = (sql: string, ...params: (string | number)[]) => Number(db.prepare(sql).get(...params)?.n)

describe('seed fictício', () => {
  it('tem 6 fornecedores, 2 compradores e 1 usuário por fornecedor', () => {
    expect(contar('SELECT count(*) AS n FROM fornecedores')).toBe(6)
    expect(contar("SELECT count(*) AS n FROM usuarios WHERE papel = 'comprador'")).toBe(2)
    expect(
      contar(
        "SELECT count(*) AS n FROM fornecedores f WHERE (SELECT count(*) FROM usuarios u WHERE u.fornecedor_id = f.id AND u.papel = 'fornecedor') = 1",
      ),
    ).toBe(6)
  })

  it('tem cerca de 100 ofertas nas 8 categorias, todas gravadas', () => {
    const total = contar('SELECT count(*) AS n FROM ofertas')
    expect(total).toBe(OFERTAS.length)
    expect(total).toBeGreaterThanOrEqual(90)
    expect(total).toBeLessThanOrEqual(120)
    const categorias = db
      .prepare('SELECT DISTINCT categoria FROM ofertas ORDER BY categoria')
      .all()
      .map((l) => String(l.categoria))
    expect(categorias).toEqual([...CATEGORIAS].sort((a, b) => a.localeCompare(b)))
  })

  it('WhatsApp só no formato fictício com DDD 00 (5500900000xxx)', () => {
    for (const f of FORNECEDORES) expect(f.whatsapp).toMatch(/^5500900000\d{3}$/)
  })

  it('cada produto aparece escrito de 3 a 5 jeitos, por fornecedores diferentes', () => {
    const porProduto = Map.groupBy(OFERTAS, (o) => o.produto)
    expect(porProduto.size).toBeGreaterThanOrEqual(25)
    for (const [produto, ofertas] of porProduto) {
      expect(ofertas.length, produto).toBeGreaterThanOrEqual(3)
      expect(ofertas.length, produto).toBeLessThanOrEqual(5)
      expect(new Set(ofertas.map((o) => o.fornecedorId)).size, produto).toBe(ofertas.length)
      expect(new Set(ofertas.map((o) => o.nome)).size, produto).toBe(ofertas.length)
    }
  })

  it('traz os pares "quase iguais" da issue #2, cada lado com ofertas no banco', () => {
    const diferencas = PARES_QUASE_IGUAIS.map((p) => p.diferenca.split(' ')[0])
    expect(diferencas).toEqual(expect.arrayContaining(['capacidade', 'modelo', 'voltagem', 'volume']))
    const nomesDe = (produto: string) => OFERTAS.filter((o) => o.produto === produto).map((o) => o.nome)
    for (const par of PARES_QUASE_IGUAIS) {
      for (const lado of [par.a, par.b]) {
        const nomes = nomesDe(lado)
        expect(nomes.length, lado).toBeGreaterThanOrEqual(3)
        for (const nome of nomes) expect(contar('SELECT count(*) AS n FROM ofertas WHERE nome = ?', nome), nome).toBe(1)
      }
    }
  })

  it('os pares citados no brief existem com o nome como o fornecedor escreve', () => {
    const existe = (padrao: string) => contar('SELECT count(*) AS n FROM ofertas WHERE nome LIKE ?', padrao) > 0
    expect(existe('%X10%128%')).toBe(true)
    expect(existe('%X10%256%')).toBe(true)
    expect(existe('%X11%128%')).toBe(true)
    expect(existe('%110V%')).toBe(true)
    expect(existe('%220V%')).toBe(true)
    expect(existe('%500 ml%')).toBe(true)
    expect(existe('%1 L%')).toBe(true)
  })

  it('usuário de fornecedor aponta para o próprio fornecedor; comprador não aponta para nenhum', () => {
    for (const u of USUARIOS) {
      const linha = db.prepare('SELECT papel, fornecedor_id FROM usuarios WHERE id = ?').get(u.id)
      expect(linha?.papel).toBe(u.papel)
      expect(linha?.fornecedor_id ?? null).toBe(u.fornecedorId)
    }
  })

  it('preços são centavos inteiros e positivos', () => {
    for (const o of OFERTAS) {
      expect(Number.isSafeInteger(o.precoCentavos), o.nome).toBe(true)
      expect(o.precoCentavos, o.nome).toBeGreaterThan(0)
    }
  })
})
