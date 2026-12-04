// Frente marca (#15): migration 0002, schema antigo, escrita, CSV e validação da marca.
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { OFERTAS } from '../db/seed/dados'
import type { UsuarioAcesso } from '@/lib/acesso'
import { CABECALHO, CABECALHO_COM_MARCA, lerCsvDeOfertas, type LinhaCsv } from '@/lib/csv/ofertas'
import { diretorioMigrations } from '@/lib/db/caminho'
import { abrirBanco, lerMigrations, migrar, prepararBanco } from '@/lib/db/migrar'
import {
  aplicarImportacao,
  buscarOfertaDoFornecedor,
  criarOferta,
  editarOferta,
  listarOfertasDoFornecedor,
} from '@/lib/ofertas/escrita'
import { listarMarcas, temColunaMarca } from '@/lib/ofertas/linha'
import { lerOfertas } from '@/lib/ofertas/leitura'
import { idDeOfertaValido, MARCA_MAX, validarOferta, type OfertaValida } from '@/lib/ofertas/validar'

const MIGRATIONS = diretorioMigrations(process.cwd())
const bruno: UsuarioAcesso = { id: 3, papel: 'fornecedor', fornecedorId: 1 }
const lampada: OfertaValida = { nome: 'Lâmpada LED Lumina 9W', categoria: 'Eletrônicos', unidade: 'un', precoCentavos: 890, estoque: 10 }

let db: DatabaseSync
beforeEach(() => {
  db = abrirBanco(':memory:')
})
afterEach(() => db.close())

function linhas(texto: string): LinhaCsv[] {
  const leitura = lerCsvDeOfertas(texto)
  if (!leitura.ok) throw new Error(leitura.erro)
  return leitura.linhas
}

const marcaGravada = (id: number) => db.prepare('SELECT marca FROM ofertas WHERE id = ?').get(id)?.marca

describe('migration 0002: ofertas.marca', () => {
  beforeEach(() => {
    migrar(db, lerMigrations(MIGRATIONS))
    db.prepare("INSERT INTO fornecedores (id, nome, cidade, uf, whatsapp) VALUES (1, 'F', 'C', 'SP', '5511900000001')").run()
  })
  const inserir = (marca: string | null) =>
    db
      .prepare("INSERT INTO ofertas (fornecedor_id, nome, marca, categoria, unidade, preco_centavos, estoque) VALUES (1, 'X', ?, 'L', 'un', 1, 1)")
      .run(marca)

  it('cria a coluna nula, de 1 a 60 caracteres', () => {
    expect(temColunaMarca(db)).toBe(true)
    expect(inserir(null).changes).toBe(1)
    expect(inserir('a'.repeat(60)).changes).toBe(1)
    expect(() => inserir('')).toThrow(/CHECK/)
    expect(() => inserir('   ')).toThrow(/CHECK/)
    expect(() => inserir('a'.repeat(61))).toThrow(/CHECK/)
  })
})

describe('banco antigo, sem a coluna marca (código novo antes da migration)', () => {
  beforeEach(() => {
    migrar(db, lerMigrations(MIGRATIONS).filter((m) => m.versao.startsWith('0001')))
    db.prepare("INSERT INTO fornecedores (id, nome, cidade, uf, whatsapp) VALUES (1, 'F', 'C', 'SP', '5511900000001')").run()
    db.prepare(
      "INSERT INTO ofertas (fornecedor_id, nome, categoria, unidade, preco_centavos, estoque) VALUES (1, 'Detergente Brilhax 500 ml', 'Limpeza', 'un', 299, 5)",
    ).run()
  })

  it('a leitura continua: comparação, painel e edição trazem marca nula', () => {
    expect(temColunaMarca(db)).toBe(false)
    expect(lerOfertas(db)).toMatchObject([{ nome: 'Detergente Brilhax 500 ml', marca: null }])
    expect(listarOfertasDoFornecedor(db, 1)).toMatchObject([{ marca: null }])
    expect(buscarOfertaDoFornecedor(db, 1, 1)).toMatchObject({ marca: null })
    expect(listarMarcas(db)).toEqual([])
  })

  it('a escrita sem marca continua; com marca é recusada (sem perder a marca em silêncio nem dar erro 500)', () => {
    expect(criarOferta(db, bruno, { ...lampada, marca: null })).toMatchObject({ ok: true })
    expect(editarOferta(db, bruno, 1, { ...lampada, nome: 'Detergente Brilhax 1 L' })).toEqual({ ok: true })
    const recusa = { ok: false, motivo: 'marca-indisponivel' }
    expect(criarOferta(db, bruno, { ...lampada, nome: 'Outra lâmpada', marca: 'Lumina' })).toEqual(recusa)
    expect(editarOferta(db, bruno, 1, { ...lampada, nome: 'Detergente Brilhax 2 L', marca: 'Brilhax' })).toEqual(recusa)
    const csv = `${CABECALHO_COM_MARCA}\nLâmpada nova;Lumina;Eletrônicos;un;1;1\n`
    expect(aplicarImportacao(db, bruno, linhas(csv))).toEqual(recusa)
    expect(db.prepare('SELECT count(*) AS n FROM ofertas').get()?.n).toBe(2)
  })

  it('depois da migration, as ofertas antigas ficam com marca nula', () => {
    migrar(db, lerMigrations(MIGRATIONS))
    expect(temColunaMarca(db)).toBe(true)
    expect(lerOfertas(db)).toMatchObject([{ marca: null }])
  })
})

describe('escrita da marca', () => {
  beforeEach(() => {
    prepararBanco(db, MIGRATIONS)
  })

  it('o seed grava a marca de toda oferta', () => {
    expect(db.prepare('SELECT count(*) AS n FROM ofertas WHERE marca IS NULL').get()?.n).toBe(0)
    expect(listarMarcas(db)).toEqual([...new Set(OFERTAS.map((o) => o.marca))].sort())
  })

  it('criar e editar gravam a marca; marca nula apaga; marca indefinida não mexe', () => {
    const criada = criarOferta(db, bruno, { ...lampada, marca: 'Lumina' })
    if (!criada.ok) throw new Error(criada.motivo)
    expect(marcaGravada(criada.id)).toBe('Lumina')

    expect(editarOferta(db, bruno, criada.id, { ...lampada, estoque: 3 })).toEqual({ ok: true })
    expect(marcaGravada(criada.id)).toBe('Lumina')

    expect(editarOferta(db, bruno, criada.id, { ...lampada, marca: null })).toEqual({ ok: true })
    expect(marcaGravada(criada.id)).toBeNull()
  })

  it('CSV com a coluna grava a marca; CSV sem a coluna atualiza sem apagar a marca', () => {
    const com = `${CABECALHO_COM_MARCA}\nLâmpada LED Lumina 9W;Lumina;Eletrônicos;un;8,90;10\nCaneta azul;;Papelaria;un;1,00;5\n`
    expect(aplicarImportacao(db, bruno, linhas(com))).toMatchObject({ ok: true, resumo: { novas: 2 } })
    const doBruno = new Map(listarOfertasDoFornecedor(db, 1).map((o) => [o.nome, o]))
    expect(doBruno.get('Lâmpada LED Lumina 9W')?.marca).toBe('Lumina')
    expect(doBruno.get('Caneta azul')?.marca).toBeNull()

    const sem = `${CABECALHO}\nLâmpada LED Lumina 9W;Eletrônicos;un;9,50;10\n`
    expect(aplicarImportacao(db, bruno, linhas(sem))).toMatchObject({ ok: true, resumo: { atualizadas: 1 } })
    const lampadaDepois = listarOfertasDoFornecedor(db, 1).find((o) => o.nome === 'Lâmpada LED Lumina 9W')
    expect(lampadaDepois).toMatchObject({ marca: 'Lumina', precoCentavos: 950 })
  })
})

describe('CSV: coluna marca opcional', () => {
  it('aceita o cabeçalho com marca e o antigo, sem ela', () => {
    expect(CABECALHO_COM_MARCA).toBe('nome;marca;categoria;unidade;preco;estoque')
    expect(linhas(`${CABECALHO_COM_MARCA}\nCaneta;Traço Fino;Papelaria;cx;12,90;40\n`)).toEqual([
      {
        numero: 2,
        ok: true,
        oferta: { nome: 'Caneta', marca: 'Traço Fino', categoria: 'Papelaria', unidade: 'cx', precoCentavos: 1290, estoque: 40 },
      },
    ])
    const [antiga] = linhas(`${CABECALHO}\nCaneta;Papelaria;cx;12,90;40\n`)
    expect(antiga).toMatchObject({ ok: true })
    expect(antiga!.ok && 'marca' in antiga!.oferta).toBe(false)
  })

  it('cabeçalho com "Marca" em qualquer caixa; marca vazia vira nula; marca longa é erro da linha', () => {
    const [vazia, longa] = linhas(`Nome;Marca;Categoria;Unidade;Preço;Estoque\nA1 x;  ;Cat;un;1;1\nA2 x;${'m'.repeat(61)};Cat;un;1;1\n`)
    expect(vazia).toMatchObject({ ok: true, oferta: { marca: null } })
    expect(longa).toMatchObject({ ok: false, erro: expect.stringMatching(/marca deve ter até 60/) })
  })

  it('linha com o número errado de colunas, conforme o cabeçalho', () => {
    expect(linhas(`${CABECALHO_COM_MARCA}\nCaneta;Papelaria;cx;12,90;40\n`)[0]).toMatchObject({
      ok: false,
      erro: 'Esperadas 6 colunas, encontradas 5.',
    })
  })

  it('recusa marca fora do lugar e coluna repetida', () => {
    for (const cabecalho of ['nome;categoria;unidade;preco;estoque;marca', 'nome;marca;marca;categoria;unidade;preco;estoque']) {
      const leitura = lerCsvDeOfertas(`${cabecalho}\nA;B;C;D;E;F;G\n`)
      expect(leitura).toMatchObject({ ok: false, erro: expect.stringMatching(/Cabeçalho inválido/) })
    }
  })
})

describe('validação', () => {
  const base = { nome: 'Caneta azul', categoria: 'Papelaria', unidade: 'cx', preco: '1', estoque: '1' }

  it('marca opcional: limpa espaços, vazia vira null, ausente fica fora, até 60 caracteres', () => {
    expect(validarOferta({ ...base, marca: '  Traço   Fino ' })).toMatchObject({ ok: true, oferta: { marca: 'Traço Fino' } })
    expect(validarOferta({ ...base, marca: '   ' })).toMatchObject({ ok: true, oferta: { marca: null } })
    expect(validarOferta({ ...base, marca: ' - ' })).toMatchObject({ ok: true, oferta: { marca: null } })
    expect(validarOferta({ ...base, marca: '®' })).toMatchObject({ ok: true, oferta: { marca: null } })
    const semMarca = validarOferta(base)
    expect(semMarca.ok && 'marca' in semMarca.oferta).toBe(false)
    expect(validarOferta({ ...base, marca: 'm'.repeat(MARCA_MAX) }).ok).toBe(true)
    expect(validarOferta({ ...base, marca: 'm'.repeat(MARCA_MAX + 1) })).toEqual({
      ok: false,
      erros: { marca: 'A marca deve ter até 60 caracteres.' },
    })
  })

  it('id de oferta vindo do cliente: só inteiro positivo seguro', () => {
    expect(idDeOfertaValido(1)).toBe(true)
    expect(idDeOfertaValido(Number.MAX_SAFE_INTEGER)).toBe(true)
    for (const invalido of [0, -1, 1.5, Number.NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', null, undefined, 1n]) {
      expect(idDeOfertaValido(invalido), String(invalido)).toBe(false)
    }
  })
})
