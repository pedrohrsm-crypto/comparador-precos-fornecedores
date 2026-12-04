// Leitura do CSV de ofertas. Módulo puro (sem banco): recebe texto, devolve linhas validadas.
import { normalizarNome } from '../ofertas/nome.ts'
import { CAMPOS, CAMPOS_OBRIGATORIOS, resumirErros, validarOferta, type CampoOferta, type OfertaBruta, type OfertaValida } from '../ofertas/validar.ts'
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

/** Cabeçalho sem a marca (o de antes da coluna `marca`), que continua aceito: nome;categoria;unidade;preco;estoque. */
export const CABECALHO = CAMPOS_OBRIGATORIOS.join(';')
/** Cabeçalho com a marca, o do arquivo de exemplo: nome;marca;categoria;unidade;preco;estoque. */
export const CABECALHO_COM_MARCA = CAMPOS.join(';')

/** Uma linha de dados do arquivo, já validada ou com o motivo do erro. */
export type LinhaCsv =
  | { numero: number; ok: true; oferta: OfertaValida }
  | { numero: number; ok: false; erro: string }

export type LeituraCsv = { ok: true; linhas: LinhaCsv[] } | { ok: false; erro: string }

/**
 * Os campos do arquivo, na ordem das colunas, ou `null` se o cabeçalho não é um dos dois aceitos.
 * Comparado sem caixa nem acento (aceita "Preço" e "Marca").
 */
function lerCabecalho(campos: string[]): readonly CampoOferta[] | null {
  const linha = campos.map((c) => normalizarNome(c)).join(';')
  if (linha === CABECALHO_COM_MARCA) return CAMPOS
  if (linha === CABECALHO) return CAMPOS_OBRIGATORIOS
  return null
}

export function lerCsvDeOfertas(texto: string): LeituraCsv {
  const limpo = semBom(texto)
  if (limpo.trim() === '') return { ok: false, erro: 'O arquivo está vazio.' }

  const tokens = tokenizar(limpo, detectarSeparador(limpo))
  if (!tokens.ok) return { ok: false, erro: `Linha ${tokens.linha}: ${tokens.erro}` }

  const [cabecalho, ...dados] = tokens.registros
  const colunas = cabecalho ? lerCabecalho(cabecalho.campos) : null
  if (colunas === null) {
    return {
      ok: false,
      erro: `Cabeçalho inválido. A primeira linha deve ser: ${CABECALHO_COM_MARCA} (ou sem a coluna marca: ${CABECALHO})`,
    }
  }
  if (dados.length === 0) return { ok: false, erro: 'O arquivo tem só o cabeçalho, sem nenhuma oferta.' }
  if (dados.length > LIMITE_LINHAS) {
    return { ok: false, erro: `O arquivo tem ${dados.length} linhas; o máximo é ${LIMITE_LINHAS}.` }
  }

  const linhas = dados.map((registro): LinhaCsv => {
    const numero = registro.linha
    if (registro.campos.length !== colunas.length) {
      return { ok: false, numero, erro: `Esperadas ${colunas.length} colunas, encontradas ${registro.campos.length}.` }
    }
    // `Map` dos campos lidos: a chave é o nome do campo, nunca texto do arquivo.
    const lidos = new Map(colunas.map((campo, i) => [campo, registro.campos[i]!]))
    const bruta: OfertaBruta = {
      nome: lidos.get('nome') ?? '',
      categoria: lidos.get('categoria') ?? '',
      unidade: lidos.get('unidade') ?? '',
      preco: lidos.get('preco') ?? '',
      estoque: lidos.get('estoque') ?? '',
    }
    const marca = lidos.get('marca')
    if (marca !== undefined) bruta.marca = marca
    const validacao = validarOferta(bruta)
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
