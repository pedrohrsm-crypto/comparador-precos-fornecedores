'use server'

import { redirect } from 'next/navigation'
import { banco } from '@/lib/db'
import { MENSAGEM_SOMENTE_LEITURA } from '@/lib/demo'
import { criarOferta, editarOferta, excluirOferta, type MotivoDaRecusa } from '@/lib/ofertas/escrita'
import { CAMPOS, idDeOfertaValido, validarOferta, type OfertaBruta } from '@/lib/ofertas/validar'
import { usuarioAtual } from '@/lib/sessao'
import { MARCA_INDISPONIVEL, type EstadoFormulario } from './tipos'

const SEM_PERMISSAO = 'Você não tem permissão para alterar esta oferta. Entre como o fornecedor dono dela.'
const NAO_ENCONTRADA = 'Esta oferta não existe mais ou não é sua.'
const NOME_REPETIDO = 'Você já tem uma oferta com este nome (a comparação não diferencia maiúsculas nem acentos).'

function lerCampos(formData: FormData): OfertaBruta {
  const valor = (campo: string) => {
    const bruto = formData.get(campo)
    return typeof bruto === 'string' ? bruto : ''
  }
  return Object.fromEntries(CAMPOS.map((campo) => [campo, valor(campo)])) as OfertaBruta
}

function recusa(valores: OfertaBruta, motivo: MotivoDaRecusa): EstadoFormulario {
  if (motivo === 'nome-repetido') return { erros: { nome: NOME_REPETIDO }, geral: null, valores }
  if (motivo === 'marca-indisponivel') return { erros: { marca: MARCA_INDISPONIVEL }, geral: null, valores }
  if (motivo === 'somente-leitura') return { erros: {}, geral: MENSAGEM_SOMENTE_LEITURA, valores }
  return { erros: {}, geral: motivo === 'proibido' ? SEM_PERMISSAO : NAO_ENCONTRADA, valores }
}

/** Cria uma oferta do fornecedor do perfil atual. */
export async function criarOfertaAcao(_estado: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const valores = lerCampos(formData)
  const validacao = validarOferta(valores)
  if (!validacao.ok) return { erros: validacao.erros, geral: null, valores }

  const resultado = criarOferta(banco(), await usuarioAtual(), validacao.oferta)
  if (!resultado.ok) return recusa(valores, resultado.motivo)
  redirect('/fornecedor?ok=criada')
}

/**
 * Edita a oferta `id` (vinculado com `bind` na página). O `id` chega do navegador: fora de inteiro positivo,
 * "não encontrada". A guarda confere o dono pelo banco, não pelo formulário.
 */
export async function editarOfertaAcao(id: number, _estado: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const valores = lerCampos(formData)
  if (!idDeOfertaValido(id)) return recusa(valores, 'nao-encontrada')
  const validacao = validarOferta(valores)
  if (!validacao.ok) return { erros: validacao.erros, geral: null, valores }

  const resultado = editarOferta(banco(), await usuarioAtual(), id, validacao.oferta)
  if (!resultado.ok) return recusa(valores, resultado.motivo)
  redirect('/fornecedor?ok=editada')
}

/** Exclui a oferta `id` (vinculado com `bind`; validado como na edição). */
export async function excluirOfertaAcao(id: number): Promise<void> {
  if (!idDeOfertaValido(id)) redirect('/fornecedor?erro=oferta')
  const resultado = excluirOferta(banco(), await usuarioAtual(), id)
  if (!resultado.ok) redirect(resultado.motivo === 'somente-leitura' ? '/fornecedor?erro=somente-leitura' : '/fornecedor?erro=oferta')
  redirect('/fornecedor?ok=excluida')
}
