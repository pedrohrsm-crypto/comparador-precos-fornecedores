// Contato com o fornecedor só pelo link `wa.me` (sem API do WhatsApp, sem chave). Módulo puro.
import { formatarCentavos } from './dinheiro.ts'

/**
 * Link `wa.me` com a mensagem já escrita. Só os dígitos do telefone entram na URL; a mensagem é
 * codificada como componente de consulta (acentos, espaços, `&`, aspas). Lança se não sobrar dígito.
 */
export function linkWhatsApp(telefone: string, mensagem: string): string {
  const digitos = telefone.replace(/\D/g, '')
  if (digitos === '') throw new RangeError(`Telefone sem dígitos: ${JSON.stringify(telefone)}`)
  // `toWellFormed`: um texto com surrogate solto faria `encodeURIComponent` lançar URIError na renderização.
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensagem.toWellFormed())}`
}

export type DadosDaMensagem = {
  fornecedorNome: string
  ofertaNome: string
  precoCentavos: number
  unidade: string
}

/** A mensagem que o comprador envia ao fornecedor sobre uma oferta. */
export function mensagemWhatsApp({ fornecedorNome, ofertaNome, precoCentavos, unidade }: DadosDaMensagem): string {
  // O preço formatado usa espaço não separável; na mensagem, um espaço comum.
  const preco = formatarCentavos(precoCentavos).replace(/ /g, ' ')
  return `Olá, ${fornecedorNome}! Vi a oferta "${ofertaNome}" a ${preco} no Comparador de Preços. Ainda tem ${unidade} em estoque?`
}

/** Link `wa.me` da oferta, com a mensagem pronta. */
export function linkDaOferta(telefone: string, dados: DadosDaMensagem): string {
  return linkWhatsApp(telefone, mensagemWhatsApp(dados))
}
