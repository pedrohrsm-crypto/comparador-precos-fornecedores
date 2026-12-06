// Marca da oferta na comparação (decisão #14, opção A). Módulo puro.
//
// A marca é atributo da regra dura: duas ofertas com marcas diferentes, depois de normalizadas, nunca
// agrupam. Marca ausente segue a decisão #13 (omissão agrupa). Quando o fornecedor não informou a marca,
// ela é procurada no nome por um dicionário feito das marcas que existem nos dados: não há lista fixa
// de marcas no código.

/** Palavras da marca ou do nome, sem acento, caixa nem pontuação: "Grão-Serrano" → ["grao", "serrano"]. */
function palavras(texto: string): string[] {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((p) => p !== '')
}

/** Forma comparável da marca: "Kávora" = "KAVORA"; "Traço Fino" = "traco-fino". `null` se não sobra nada. */
export function normalizarMarca(marca: string | null | undefined): string | null {
  if (marca == null) return null
  const lista = palavras(marca)
  return lista.length === 0 ? null : lista.join(' ')
}

/**
 * Dicionário de marcas para achar a marca no nome. Chave: a primeira palavra da marca; valor: as marcas
 * que começam por ela, como listas de palavras, da mais longa para a mais curta. `Map`, porque a chave
 * vem do texto do fornecedor (04 8.5).
 */
export type DicionarioDeMarcas = ReadonlyMap<string, readonly (readonly string[])[]>

export function dicionarioDeMarcas(marcas: Iterable<string | null | undefined>): DicionarioDeMarcas {
  const distintas = new Set<string>()
  for (const marca of marcas) {
    const normalizada = normalizarMarca(marca)
    if (normalizada !== null) distintas.add(normalizada)
  }
  const dicionario = new Map<string, string[][]>()
  for (const marca of [...distintas].sort()) {
    const lista = marca.split(' ')
    const mesmaInicial = dicionario.get(lista[0]!) ?? []
    mesmaInicial.push(lista)
    dicionario.set(lista[0]!, mesmaInicial)
  }
  for (const lista of dicionario.values()) lista.sort((a, b) => b.length - a.length)
  return dicionario
}

/**
 * A marca do dicionário que aparece no nome, palavra por palavra (já normalizada), ou `null`.
 * Se mais de uma aparece, vale a de mais palavras ("Campina Alta" antes de "Alta"). Duas marcas
 * diferentes do mesmo tamanho ("Fone Pro Sonora" com as marcas Pro e Sonora) são ambíguas: `null`,
 * e a marca não barra o agrupamento (decisão #13), em vez de barrar pelo palpite errado.
 */
export function extrairMarca(nome: string, dicionario: DicionarioDeMarcas): string | null {
  if (dicionario.size === 0) return null
  const lista = palavras(nome)
  let achada: string | null = null
  let tamanho = 0
  let ambigua = false
  for (let i = 0; i < lista.length; i++) {
    // As marcas que começam nesta palavra vêm da mais longa para a mais curta: vale a primeira que casa.
    const marca = (dicionario.get(lista[i]!) ?? []).find((m) => m.every((palavra, k) => lista[i + k] === palavra))
    if (marca === undefined || marca.length < tamanho) continue
    const texto = marca.join(' ')
    if (marca.length > tamanho) {
      achada = texto
      tamanho = marca.length
      ambigua = false
    } else if (texto !== achada) {
      ambigua = true
    }
  }
  return ambigua ? null : achada
}

/**
 * A marca que a comparação usa: a informada (normalizada). Se vazia: a que quem leu do banco já procurou
 * no nome (`marcaDoNome`; `null` = procurou e não achou, ou achou ambígua), sem procurar de novo num
 * dicionário menor; se ninguém procurou (`undefined`), a achada agora pelo dicionário.
 */
export function marcaDaOferta(
  oferta: { nome: string; marca?: string | null; marcaDoNome?: string | null },
  dicionario: DicionarioDeMarcas,
): string | null {
  const informada = normalizarMarca(oferta.marca)
  if (informada !== null) return informada
  if (oferta.marcaDoNome !== undefined) return normalizarMarca(oferta.marcaDoNome)
  return extrairMarca(oferta.nome, dicionario)
}

/** Regra dura da marca: só barra quando as duas ofertas têm marca e elas diferem. */
export function marcasCompativeis(a: string | null, b: string | null): boolean {
  return a === null || b === null || a === b
}
