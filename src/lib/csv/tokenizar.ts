// Tokenizador de CSV, puro e genérico (RFC 4180 com separador `;` ou `,`).
// Campos entre aspas podem conter o separador, quebra de linha e aspas duplicadas ("").

export type Separador = ';' | ','

export type Registro = {
  /** Linha do arquivo (começa em 1) onde o registro começa; conta as linhas dentro de aspas. */
  linha: number
  campos: string[]
}

export type ResultadoTokenizacao =
  | { ok: true; registros: Registro[] }
  | { ok: false; erro: string; linha: number }

/**
 * Escolhe o separador pela primeira linha: o que aparece mais vezes fora de aspas.
 * Empate (inclusive zero dos dois) fica com `;`, o padrão do Excel em português.
 */
export function detectarSeparador(texto: string): Separador {
  let pontoEVirgula = 0
  let virgula = 0
  let dentroDeAspas = false
  for (const caractere of texto) {
    if (caractere === '"') dentroDeAspas = !dentroDeAspas
    else if (!dentroDeAspas) {
      if (caractere === '\n' || caractere === '\r') break
      if (caractere === ';') pontoEVirgula++
      else if (caractere === ',') virgula++
    }
  }
  return virgula > pontoEVirgula ? ',' : ';'
}

/** Tira o BOM (marca de ordem de bytes) que o Excel põe no início de arquivos UTF-8. */
export function semBom(texto: string): string {
  return texto.startsWith('﻿') ? texto.slice(1) : texto
}

/** Divide o texto em registros. Linhas totalmente vazias são descartadas. */
export function tokenizar(texto: string, separador: Separador): ResultadoTokenizacao {
  const registros: Registro[] = []
  let campos: string[] = []
  let campo = ''
  let dentroDeAspas = false
  let campoTeveAspas = false
  let registroTeveAspas = false
  let linha = 1
  let linhaDoRegistro = 1
  let linhaDasAspas = 1

  const fecharCampo = () => {
    campos.push(campo)
    campo = ''
    campoTeveAspas = false
  }
  const fecharRegistro = () => {
    fecharCampo()
    // Linha vazia: sem texto em nenhum campo e sem aspas (o Excel grava linhas em branco como ";;;;").
    const vazio = campos.every((c) => c.trim() === '') && !registroTeveAspas
    if (!vazio) registros.push({ linha: linhaDoRegistro, campos })
    campos = []
    registroTeveAspas = false
  }

  for (let i = 0; i < texto.length; i++) {
    const caractere = texto[i]!
    if (dentroDeAspas) {
      if (caractere === '"') {
        if (texto[i + 1] === '"') {
          campo += '"'
          i++
        } else {
          dentroDeAspas = false
        }
      } else {
        // Quebra de linha dentro de aspas: \n, \r\n (contada no \n) ou \r sozinho (Excel antigo para Mac).
        if (caractere === '\n' || (caractere === '\r' && texto[i + 1] !== '\n')) linha++
        campo += caractere
      }
      continue
    }

    if (caractere === '"' && campo.trim() === '' && !campoTeveAspas) {
      // Aspas de abertura: só valem no começo do campo (espaços antes são ignorados).
      dentroDeAspas = true
      campoTeveAspas = true
      registroTeveAspas = true
      linhaDasAspas = linha
      campo = ''
    } else if (caractere === separador) {
      fecharCampo()
    } else if (caractere === '\n' || caractere === '\r') {
      if (caractere === '\r' && texto[i + 1] === '\n') i++
      fecharRegistro()
      linha++
      linhaDoRegistro = linha
    } else {
      campo += caractere
    }
  }

  if (dentroDeAspas) {
    return { ok: false, erro: 'Aspas abertas e não fechadas.', linha: linhaDasAspas }
  }
  if (campo !== '' || campos.length > 0 || campoTeveAspas) fecharRegistro()
  return { ok: true, registros }
}
