// Como a oferta aparece e é digitada na tela do fornecedor. Sem regra de negócio: preço e data só se formatam aqui.
import { formatarCentavos } from '../dinheiro.ts'

const FORMATO_DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
})

/** "2026-12-03T21:05:00.000Z" → "03/12/2026 18:05" (horário de Brasília). */
export function formatarDataHora(iso: string): string {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) throw new RangeError(`Data inválida: ${iso}`)
  return FORMATO_DATA_HORA.format(data).replace(',', '')
}

/** 123450 → "1.234,50": o valor do campo de preço numa edição (o mesmo que `lerPreco` aceita de volta). */
export function precoParaCampo(centavos: number): string {
  return formatarCentavos(centavos).replace(/^R\$[\s ]+/, '')
}
