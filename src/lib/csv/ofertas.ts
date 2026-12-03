// Leitura do CSV de ofertas. Módulo puro (sem banco): recebe texto, devolve linhas validadas.
import { normalizarNome } from '../ofertas/nome.ts'
import { CAMPOS, resumirErros, validarOferta, type OfertaValida } from '../ofertas/validar.ts'
import { detectarSeparador, semBom, tokenizar } from './tokenizar.ts'

/** Tamanho máximo do arquivo: 1 MB (decimal), abaixo do limite de 1 MiB do corpo de uma Server Action. */
export const LIMITE_BYTES = 1_000_000
export const LIMITE_LINHAS = 2000

/**
 * Confere o tamanho do arquivo **como foi enviado** (não o do texto já decodificado: um CSV do Excel em
 * Windows-1252 cresce ao virar UTF-8). Devolve a mensagem de erro, ou `null` se cabe.
 */
export function erroDeTamanho(bytes: number): string | null {
  return bytes > LIMITE_BYTES ? 'O arquivo passa de 1 MB.' : null
}

export const CABECALHO = CAMPOS.join(';') // nome;categoria;unidade;preco;estoque

/** Uma linha de dados do arquivo, já validada ou com o motivo do erro. */
export type LinhaCsv =
  | { numero: number; ok: true; oferta: OfertaValida }
  | { numero: number; ok: false; erro: string }

export type LeituraCsv = { ok: true; linhas: LinhaCsv[] } | { ok: false; erro: string }

/** Cabeçalho comparado sem caixa nem acento (aceita "Preço"). */
function colunasDoCabecalho(campos: string[]): string[] {
  return campos.map((c) => normalizarNome(c))
}

export function lerCsvDeOfertas(texto: string): LeituraCsv {
  const limpo = semBom(texto)
  if (limpo.trim() === '') return { ok: false, erro: 'O arquivo está vazio.' }

  const tokens = tokenizar(limpo, detectarSeparador(limpo))
  if (!tokens.ok) return { ok: false, erro: `Linha ${tokens.linha}: ${tokens.erro}` }

  const [cabecalho, ...dados] = tokens.registros
  if (!cabecalho || colunasDoCabecalho(cabecalho.campos).join(';') !== CABECALHO) {
    return { ok: false, erro: `Cabeçalho inválido. A primeira linha deve ser: ${CABECALHO}` }
  }
  if (dados.length === 0) return { ok: false, erro: 'O arquivo tem só o cabeçalho, sem nenhuma oferta.' }
  if (dados.length > LIMITE_LINHAS) {
    return { ok: false, erro: `O arquivo tem ${dados.length} linhas; o máximo é ${LIMITE_LINHAS}.` }
  }

  const linhas = dados.map((registro): LinhaCsv => {
    const numero = registro.linha
    if (registro.campos.length !== CAMPOS.length) {
      return {
        ok: false,
        numero,
        erro: `Esperadas ${CAMPOS.length} colunas, encontradas ${registro.campos.length}.`,
      }
    }
    const [nome, categoria, unidade, preco, estoque] = registro.campos as [string, string, string, string, string]
    const validacao = validarOferta({ nome, categoria, unidade, preco, estoque })
    return validacao.ok
      ? { ok: true, numero, oferta: validacao.oferta }
      : { ok: false, numero, erro: resumirErros(validacao.erros) }
  })
  return { ok: true, linhas }
}

/**
 * Lê os bytes de um arquivo: UTF-8 (com ou sem BOM) ou, se não for UTF-8 válido, Windows-1252
 * (o que o Excel em português grava com "CSV (separado por vírgulas)").
 */
export function decodificarCsv(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch (erro) {
    // Bytes que não são UTF-8 válido fazem o decodificador lançar TypeError; qualquer outra falha sobe.
    if (!(erro instanceof TypeError)) throw erro
    return new TextDecoder('windows-1252').decode(bytes)
  }
}
