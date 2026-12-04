import type { ErrosDaOferta, OfertaBruta } from '@/lib/ofertas/validar'

/** Estado do formulário de oferta: o que a Server Action devolve quando não redireciona. */
export type EstadoFormulario = {
  erros: ErrosDaOferta
  /** Erro que não é de um campo (sem permissão, oferta que sumiu). */
  geral: string | null
  /** O que a pessoa digitou, para o formulário não perder o texto. */
  valores: OfertaBruta
}

export const VALORES_VAZIOS: OfertaBruta = { nome: '', marca: '', categoria: '', unidade: '', preco: '', estoque: '' }
