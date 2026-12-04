// Comparação de nomes de oferta sem diferenciar caixa, acento nem espaços repetidos.
// Mora aqui e só aqui: a importação de CSV e o formulário usam a mesma regra.

/** "  ÁGUA   Sanitária " → "agua sanitaria". */
export function normalizarNome(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ')
    .trim()
}
