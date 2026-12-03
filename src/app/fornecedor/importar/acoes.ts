'use server'

import { decodificarCsv, LIMITE_BYTES, lerCsvDeOfertas } from '@/lib/csv/ofertas'
import { banco } from '@/lib/db'
import { aplicarImportacao, fornecedorDoUsuario, planejarImportacao, resumirImportacao, textoDoResumo } from '@/lib/ofertas/escrita'
import { usuarioAtual } from '@/lib/sessao'
import type { EstadoImportacao } from './estado'

/**
 * Uma ação só para os dois passos, escolhida pelo campo `acao`:
 *  - `previsualizar`: lê o arquivo enviado e mostra o que cada linha vai virar, sem gravar;
 *  - `confirmar`: lê o texto devolvido pelo formulário de confirmação e grava numa transação.
 * Nos dois, o servidor lê e valida o CSV de novo: nada que o navegador mande como "já validado" é confiado.
 */
export async function importarCsv(_estado: EstadoImportacao, formData: FormData): Promise<EstadoImportacao> {
  const usuario = await usuarioAtual()
  const fornecedorId = fornecedorDoUsuario(usuario)
  if (fornecedorId === null) return { fase: 'erro', erro: 'Só um perfil de fornecedor pode importar ofertas.' }

  if (formData.get('acao') === 'confirmar') return confirmar(usuario, formData)
  return previsualizar(fornecedorId, formData)
}

async function previsualizar(fornecedorId: number, formData: FormData): Promise<EstadoImportacao> {
  const arquivo = formData.get('arquivo')
  if (!(arquivo instanceof File) || arquivo.size === 0) return { fase: 'erro', erro: 'Escolha um arquivo CSV.' }
  if (arquivo.size > LIMITE_BYTES) return { fase: 'erro', erro: 'O arquivo passa de 1 MB.' }

  const texto = decodificarCsv(new Uint8Array(await arquivo.arrayBuffer()))
  const leitura = lerCsvDeOfertas(texto)
  if (!leitura.ok) return { fase: 'erro', erro: leitura.erro }

  const linhas = planejarImportacao(banco(), fornecedorId, leitura.linhas)
  const resumo = resumirImportacao(linhas)
  return { fase: 'previa', texto, linhas, resumo: textoDoResumo(resumo), aGravar: resumo.novas + resumo.atualizadas }
}

async function confirmar(usuario: Awaited<ReturnType<typeof usuarioAtual>>, formData: FormData): Promise<EstadoImportacao> {
  const texto = formData.get('csv')
  if (typeof texto !== 'string') return { fase: 'erro', erro: 'Não encontrei o arquivo para confirmar. Envie-o de novo.' }

  const leitura = lerCsvDeOfertas(texto)
  if (!leitura.ok) return { fase: 'erro', erro: leitura.erro }

  const resultado = aplicarImportacao(banco(), usuario, leitura.linhas)
  if (!resultado.ok) return { fase: 'erro', erro: 'Você não tem permissão para importar ofertas.' }
  return { fase: 'concluida', resumo: textoDoResumo(resultado.resumo) }
}
