// Dinheiro mora aqui e só aqui: o banco guarda centavos inteiros; a tela mostra em reais (pt-BR).

/** Espaço não separável entre "R$" e o valor, como no padrão brasileiro (não quebra linha). */
const ESPACO = ' '

/** 12990 → "R$ 129,90" (com espaço não separável). Lança para valor que não é inteiro seguro. */
export function formatarCentavos(centavos: number): string {
  if (!Number.isSafeInteger(centavos)) {
    throw new RangeError(`Valor em centavos inválido: ${centavos}`)
  }
  const sinal = centavos < 0 ? '-' : ''
  const absoluto = Math.abs(centavos)
  const reais = Math.trunc(absoluto / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const resto = (absoluto % 100).toString().padStart(2, '0')
  return `${sinal}R$${ESPACO}${reais},${resto}`
}

export type LeituraDePreco = { ok: true; centavos: number } | { ok: false; erro: string }

// Formatos aceitos (o primeiro que casar vence):
// O primeiro grupo do milhar não começa com zero: "0.500" é ambíguo (meio real? quinhentos?) e é recusado.
const BR_COM_MILHAR = /^([1-9]\d{0,2}(?:\.\d{3})+)(?:,(\d{1,2}))?$/ // 1.234,56 · 1.234
const BR_SIMPLES = /^(\d+)(?:,(\d{1,2}))?$/ // 1234,56 · 12,9 · 1234
const PONTO_DECIMAL = /^(\d+)\.(\d{1,2})$/ // 1234.56 · 12.5

/**
 * Lê um preço digitado por pessoa ("1.234,56", "1234.56", "12,9", "R$ 10") e devolve centavos.
 * Rejeita negativo, texto inválido e formatos ambíguos como "1,234" ou "1,234.56".
 */
export function lerPreco(texto: string): LeituraDePreco {
  const limpo = texto
    .replace(/ /g, ' ')
    .trim()
    .replace(/^R\$\s*/i, '')
    .trim()
  if (limpo === '') return { ok: false, erro: 'Informe o preço.' }
  if (limpo.startsWith('-')) return { ok: false, erro: 'O preço não pode ser negativo.' }

  const casamento = BR_COM_MILHAR.exec(limpo) ?? BR_SIMPLES.exec(limpo) ?? PONTO_DECIMAL.exec(limpo)
  if (!casamento) return { ok: false, erro: 'Preço inválido. Use, por exemplo, 1.234,56 ou 12,90.' }

  const inteiro = casamento[1]!.replace(/\./g, '')
  const decimal = (casamento[2] ?? '').padEnd(2, '0')
  const centavos = Number(inteiro) * 100 + Number(decimal)
  if (!Number.isSafeInteger(centavos)) return { ok: false, erro: 'Preço grande demais.' }
  return { ok: true, centavos }
}
