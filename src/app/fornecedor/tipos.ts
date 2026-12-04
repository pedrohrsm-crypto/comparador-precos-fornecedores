import type { ErrosDaOferta, OfertaBruta } from '@/lib/ofertas/validar'

/** Estado do formulário de oferta: o que a Server Action devolve quando não redireciona. */
export type EstadoFormulario = {
  erros: ErrosDaOferta
  /** Erro que não é de um campo (sem permissão, oferta que sumiu). */
  geral: string | null
  /** O que a pessoa digitou, para o formulário não perder o texto. */
  valores: OfertaBruta
}

/**
 * Recusa `marca-indisponivel` (o banco ainda sem a coluna marca), igual no formulário e na importação.
 * Vale para os dois: "sem a marca" é deixar o campo vazio ou enviar o CSV sem a coluna.
 */
export const MARCA_INDISPONIVEL =
  'A marca ainda não pode ser gravada: o sistema está em atualização. Salve sem a marca ou tente de novo mais tarde.'

export const VALORES_VAZIOS: OfertaBruta = { nome: '', marca: '', categoria: '', unidade: '', preco: '', estoque: '' }
