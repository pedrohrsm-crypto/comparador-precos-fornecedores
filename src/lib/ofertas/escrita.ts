// Leitura e escrita das ofertas do fornecedor. Recebe a conexão e o usuário como parâmetro: sem cookie
// e sem `server-only`, para os testes usarem banco em memória. Toda escrita:
//   1. confere a guarda `podeEditarOferta` (o dono vem do banco, nunca do formulário);
//   2. põe o fornecedor no WHERE do SQL (segunda barreira);
//   3. confere as linhas afetadas (`escrever`).
import type { DatabaseSync, StatementSync } from 'node:sqlite'
import { podeEditarOferta, type UsuarioAcesso } from '../acesso.ts'
import type { LinhaCsv } from '../csv/ofertas.ts'
import { emTransacao } from '../db/migrar.ts'
import { modoSomenteLeitura } from '../demo.ts'
import { escrever } from '../db/escrita.ts'
import { colunasDaOferta, inteiro, paraOfertaLida, temColunaMarca, texto, type LinhaSql, type OfertaLida } from './linha.ts'
import { normalizarNome } from './nome.ts'
import type { OfertaValida } from './validar.ts'

export type OfertaDoPainel = OfertaLida & {
  /** ISO 8601 em UTC, como está no banco. */
  atualizadoEm: string
}

function paraOferta(linha: LinhaSql): OfertaDoPainel {
  return { ...paraOfertaLida(linha), atualizadoEm: texto(linha, 'atualizado_em') }
}

const colunas = (db: DatabaseSync) => `${colunasDaOferta(db)}, atualizado_em`

/**
 * As duas escritas da oferta, montadas para o schema que o banco tem. Sem a coluna `marca` (banco antes
 * da migration 0002), grava sem ela; mas lança se houver marca a gravar, para não perdê-la em silêncio.
 * Com `marca` indefinida (CSV sem a coluna), o UPDATE não mexe na marca gravada.
 */
function escritas(db: DatabaseSync) {
  const comMarca = temColunaMarca(db)
  // Segunda barreira: quem chama já devolveu `marca-indisponivel`; aqui só se chega por erro de programa.
  const exigirColuna = (o: OfertaValida) => {
    if (!comMarca && o.marca != null) {
      throw new Error('O banco ainda não tem a coluna ofertas.marca: aplique a migration 0002 antes de gravar marca.')
    }
  }
  // Cada SQL é preparado uma vez por chamada de `escritas` (uma importação inteira usa os mesmos).
  const preparados = new Map<string, StatementSync>()
  const preparar = (sql: string) => {
    let stmt = preparados.get(sql)
    if (!stmt) {
      stmt = db.prepare(sql)
      preparados.set(sql, stmt)
    }
    return stmt
  }
  const sqlInserir = comMarca
    ? `INSERT INTO ofertas (fornecedor_id, nome, marca, categoria, unidade, preco_centavos, estoque)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    : `INSERT INTO ofertas (fornecedor_id, nome, categoria, unidade, preco_centavos, estoque)
       VALUES (?, ?, ?, ?, ?, ?)`
  // `fornecedor_id` no WHERE é a segunda barreira (o dono já foi conferido pela guarda).
  const sqlAtualizar = (mudaMarca: boolean) => `UPDATE ofertas
                  SET nome = ?, ${mudaMarca ? 'marca = ?, ' : ''}categoria = ?, unidade = ?, preco_centavos = ?, estoque = ?,
                      atualizado_em = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
                WHERE id = ? AND fornecedor_id = ?`
  return {
    inserir(fornecedorId: number, o: OfertaValida) {
      exigirColuna(o)
      const marca = comMarca ? [o.marca ?? null] : []
      return escrever(preparar(sqlInserir), [fornecedorId, o.nome, ...marca, o.categoria, o.unidade, o.precoCentavos, o.estoque])
    },
    atualizar(id: number, fornecedorId: number, o: OfertaValida) {
      exigirColuna(o)
      const mudaMarca = comMarca && o.marca !== undefined
      const marca = mudaMarca ? [o.marca ?? null] : []
      return escrever(preparar(sqlAtualizar(mudaMarca)), [o.nome, ...marca, o.categoria, o.unidade, o.precoCentavos, o.estoque, id, fornecedorId])
    },
  }
}

/** O fornecedor do usuário, ou `null` se ele não é fornecedor. */
export function fornecedorDoUsuario(usuario: UsuarioAcesso | null): number | null {
  return usuario !== null && usuario.papel === 'fornecedor' ? usuario.fornecedorId : null
}

/** Ofertas do fornecedor, as atualizadas há menos tempo primeiro. */
export function listarOfertasDoFornecedor(db: DatabaseSync, fornecedorId: number): OfertaDoPainel[] {
  return db
    .prepare(`SELECT ${colunas(db)} FROM ofertas WHERE fornecedor_id = ? ORDER BY atualizado_em DESC, id DESC`)
    .all(fornecedorId)
    .map(paraOferta)
}

/** Uma oferta do fornecedor; `null` se não existe ou é de outro fornecedor. */
export function buscarOfertaDoFornecedor(db: DatabaseSync, fornecedorId: number, id: number): OfertaDoPainel | null {
  const linha = db.prepare(`SELECT ${colunas(db)} FROM ofertas WHERE id = ? AND fornecedor_id = ?`).get(id, fornecedorId)
  return linha ? paraOferta(linha) : null
}

/** Categorias já usadas no catálogo, para sugerir no formulário ("Limpeza" e "limpeza" contam como uma). */
export function listarCategorias(db: DatabaseSync): string[] {
  return db
    .prepare('SELECT MIN(categoria) AS categoria FROM ofertas GROUP BY categoria COLLATE NOCASE ORDER BY 1 COLLATE NOCASE')
    .all()
    .map((linha) => texto(linha, 'categoria'))
}

export type ResultadoEscrita<T = Record<never, never>> =
  | ({ ok: true } & T)
  | { ok: false; motivo: MotivoDaRecusa }

/**
 * `marca-indisponivel`: há marca a gravar, mas o banco ainda não tem a coluna (o código chegou antes da
 * migration 0002). Vira erro do campo, não erro 500, e nada é gravado sem a marca.
 * `somente-leitura`: a demonstração pública não grava (ver `src/lib/demo.ts`); nada é gravado.
 */
export type MotivoDaRecusa = 'proibido' | 'nao-encontrada' | 'nome-repetido' | 'marca-indisponivel' | 'somente-leitura'

const semColunaParaMarca = (db: DatabaseSync, ofertas: readonly OfertaValida[]) =>
  ofertas.some((o) => o.marca != null) && !temColunaMarca(db)

/** Ofertas do fornecedor por nome normalizado. Se houver nomes repetidos no banco, vale a mais antiga. */
function indicePorNome(db: DatabaseSync, fornecedorId: number): Map<string, number> {
  const indice = new Map<string, number>()
  const linhas = db.prepare('SELECT id, nome FROM ofertas WHERE fornecedor_id = ? ORDER BY id').all(fornecedorId)
  for (const linha of linhas) {
    const chave = normalizarNome(texto(linha, 'nome'))
    if (!indice.has(chave)) indice.set(chave, inteiro(linha, 'id'))
  }
  return indice
}

export function criarOferta(
  db: DatabaseSync,
  usuario: UsuarioAcesso | null,
  oferta: OfertaValida,
): ResultadoEscrita<{ id: number }> {
  const fornecedorId = fornecedorDoUsuario(usuario)
  if (fornecedorId === null || !podeEditarOferta(usuario, { fornecedorId })) return { ok: false, motivo: 'proibido' }
  if (modoSomenteLeitura()) return { ok: false, motivo: 'somente-leitura' }

  return emTransacao(db, () => {
    if (semColunaParaMarca(db, [oferta])) return { ok: false, motivo: 'marca-indisponivel' } as const
    if (indicePorNome(db, fornecedorId).has(normalizarNome(oferta.nome))) {
      return { ok: false, motivo: 'nome-repetido' } as const
    }
    const { lastInsertRowid } = escritas(db).inserir(fornecedorId, oferta)
    return { ok: true, id: lastInsertRowid } as const
  })
}

export function editarOferta(
  db: DatabaseSync,
  usuario: UsuarioAcesso | null,
  id: number,
  oferta: OfertaValida,
): ResultadoEscrita {
  // Quem não é fornecedor leva "proibido" sem nem consultar o id. Para um fornecedor, oferta que não existe e
  // oferta de outro dão a mesma resposta, para o id de terceiros não poder ser sondado.
  if (fornecedorDoUsuario(usuario) === null) return { ok: false, motivo: 'proibido' }
  if (modoSomenteLeitura()) return { ok: false, motivo: 'somente-leitura' }
  return emTransacao(db, () => {
    const dono = donoDaOferta(db, id)
    if (dono === null || !podeEditarOferta(usuario, { fornecedorId: dono })) {
      return { ok: false, motivo: 'nao-encontrada' } as const
    }

    if (semColunaParaMarca(db, [oferta])) return { ok: false, motivo: 'marca-indisponivel' } as const
    const mesmoNome = indicePorNome(db, dono).get(normalizarNome(oferta.nome))
    if (mesmoNome !== undefined && mesmoNome !== id) return { ok: false, motivo: 'nome-repetido' } as const

    escritas(db).atualizar(id, dono, oferta)
    return { ok: true } as const
  })
}

export function excluirOferta(db: DatabaseSync, usuario: UsuarioAcesso | null, id: number): ResultadoEscrita {
  if (fornecedorDoUsuario(usuario) === null) return { ok: false, motivo: 'proibido' }
  if (modoSomenteLeitura()) return { ok: false, motivo: 'somente-leitura' }
  return emTransacao(db, () => {
    const dono = donoDaOferta(db, id)
    if (dono === null || !podeEditarOferta(usuario, { fornecedorId: dono })) {
      return { ok: false, motivo: 'nao-encontrada' } as const
    }

    escrever(db.prepare('DELETE FROM ofertas WHERE id = ? AND fornecedor_id = ?'), [id, dono])
    return { ok: true } as const
  })
}

function donoDaOferta(db: DatabaseSync, id: number): number | null {
  const linha = db.prepare('SELECT fornecedor_id FROM ofertas WHERE id = ?').get(id)
  return linha ? inteiro(linha, 'fornecedor_id') : null
}

// ---------------------------------------------------------------- importação por CSV

export type LinhaPlanejada =
  | { numero: number; status: 'nova'; oferta: OfertaValida }
  | { numero: number; status: 'atualiza'; oferta: OfertaValida; ofertaId: number }
  | { numero: number; status: 'erro'; erro: string }

export type ResumoDaImportacao = { novas: number; atualizadas: number; erros: number }

/**
 * Decide o que cada linha do CSV vira, sem gravar: "nova", "atualiza" (mesmo nome normalizado, só entre
 * as ofertas do próprio fornecedor) ou "erro". Um nome repetido dentro do arquivo é erro na segunda vez.
 */
export function planejarImportacao(db: DatabaseSync, fornecedorId: number, linhas: LinhaCsv[]): LinhaPlanejada[] {
  const existentes = indicePorNome(db, fornecedorId)
  const vistasNoArquivo = new Map<string, number>()
  return linhas.map((linha): LinhaPlanejada => {
    if (!linha.ok) return { numero: linha.numero, status: 'erro', erro: linha.erro }
    const chave = normalizarNome(linha.oferta.nome)
    const anterior = vistasNoArquivo.get(chave)
    if (anterior !== undefined) {
      return { numero: linha.numero, status: 'erro', erro: `O nome repete o da linha ${anterior}.` }
    }
    vistasNoArquivo.set(chave, linha.numero)
    const ofertaId = existentes.get(chave)
    return ofertaId === undefined
      ? { numero: linha.numero, status: 'nova', oferta: linha.oferta }
      : { numero: linha.numero, status: 'atualiza', oferta: linha.oferta, ofertaId }
  })
}

export function resumirImportacao(linhas: LinhaPlanejada[]): ResumoDaImportacao {
  return {
    novas: linhas.filter((l) => l.status === 'nova').length,
    atualizadas: linhas.filter((l) => l.status === 'atualiza').length,
    erros: linhas.filter((l) => l.status === 'erro').length,
  }
}

/** "12 novas, 3 atualizadas, 2 com erro" (e "1 nova", "1 atualizada", "1 com erro"). */
export function textoDoResumo({ novas, atualizadas, erros }: ResumoDaImportacao): string {
  return [
    `${novas} ${novas === 1 ? 'nova' : 'novas'}`,
    `${atualizadas} ${atualizadas === 1 ? 'atualizada' : 'atualizadas'}`,
    `${erros} com erro`,
  ].join(', ')
}

/**
 * Grava as linhas válidas numa transação só. O plano é refeito dentro da transação (com o banco como está
 * agora), então uma oferta criada entre a pré-visualização e a confirmação não vira duplicata. Se qualquer
 * escrita falhar, nada é gravado.
 */
export function aplicarImportacao(
  db: DatabaseSync,
  usuario: UsuarioAcesso | null,
  linhas: LinhaCsv[],
): ResultadoEscrita<{ resumo: ResumoDaImportacao }> {
  const fornecedorId = fornecedorDoUsuario(usuario)
  if (fornecedorId === null || !podeEditarOferta(usuario, { fornecedorId })) return { ok: false, motivo: 'proibido' }
  if (modoSomenteLeitura()) return { ok: false, motivo: 'somente-leitura' }

  return emTransacao(db, () => {
    const plano = planejarImportacao(db, fornecedorId, linhas)
    const aGravar = plano.flatMap((l) => (l.status === 'erro' ? [] : [l.oferta]))
    if (semColunaParaMarca(db, aGravar)) return { ok: false, motivo: 'marca-indisponivel' } as const
    const { inserir, atualizar } = escritas(db)
    for (const linha of plano) {
      if (linha.status === 'nova') inserir(fornecedorId, linha.oferta)
      else if (linha.status === 'atualiza') atualizar(linha.ofertaId, fornecedorId, linha.oferta)
    }
    return { ok: true, resumo: resumirImportacao(plano) } as const
  })
}
