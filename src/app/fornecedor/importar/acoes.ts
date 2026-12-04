'use server'

import { decodificarCsv, erroDeTamanho, lerCsvDeOfertas } from '@/lib/csv/ofertas'
import { banco } from '@/lib/db'
import { MENSAGEM_SOMENTE_LEITURA } from '@/lib/demo'
import { aplicarImportacao, fornecedorDoUsuario, planejarImportacao, resumirImportacao, textoDoResumo } from '@/lib/ofertas/escrita'
import { usuarioAtual } from '@/lib/sessao'
import { MARCA_INDISPONIVEL } from '../tipos'
import type { EstadoImportacao } from './estado'

type Usuario = Awaited<ReturnType<typeof usuarioAtual>>

/**
 * Uma ação só para os dois passos, escolhida pelo campo `acao`:
 *  - `previsualizar`: lê o arquivo enviado e mostra o que cada linha vai virar, sem gravar;
 *  - `confirmar`: recebe o mesmo arquivo de novo e grava as linhas válidas numa transação.
 * Nos dois, o servidor lê e valida o CSV do zero: nada que o navegador mande como "já validado" é confiado.
 */
export async function importarCsv(_estado: EstadoImportacao, formData: FormData): Promise<EstadoImportacao> {
  const usuario = await usuarioAtual()
  const fornecedorId = fornecedorDoUsuario(usuario)
  if (fornecedorId === null) return { fase: 'erro', erro: 'Só um perfil de fornecedor pode importar ofertas.' }

  const leitura = await lerArquivo(formData)
  if (!leitura.ok) return { fase: 'erro', erro: leitura.erro }

  return formData.get('acao') === 'confirmar'
    ? confirmar(usuario, leitura.linhas)
    : previsualizar(fornecedorId, leitura.linhas)
}

/** O arquivo do formulário, já decodificado e lido linha a linha; ou o motivo de não servir. */
async function lerArquivo(formData: FormData) {
  const arquivo = formData.get('arquivo')
  if (!(arquivo instanceof File) || arquivo.size === 0) return { ok: false, erro: 'Escolha um arquivo CSV.' } as const
  const tamanho = erroDeTamanho(arquivo.size)
  if (tamanho) return { ok: false, erro: tamanho } as const

  return lerCsvDeOfertas(decodificarCsv(new Uint8Array(await arquivo.arrayBuffer())))
}

type Linhas = Extract<ReturnType<typeof lerCsvDeOfertas>, { ok: true }>['linhas']

function previsualizar(fornecedorId: number, linhasLidas: Linhas): EstadoImportacao {
  const linhas = planejarImportacao(banco(), fornecedorId, linhasLidas)
  const resumo = resumirImportacao(linhas)
  return { fase: 'previa', linhas, resumo: textoDoResumo(resumo), aGravar: resumo.novas + resumo.atualizadas }
}

function confirmar(usuario: Usuario, linhasLidas: Linhas): EstadoImportacao {
  const resultado = aplicarImportacao(banco(), usuario, linhasLidas)
  if (!resultado.ok) {
    if (resultado.motivo === 'somente-leitura') return { fase: 'erro', erro: MENSAGEM_SOMENTE_LEITURA }
    return resultado.motivo === 'marca-indisponivel'
      ? { fase: 'erro', erro: MARCA_INDISPONIVEL }
      : { fase: 'erro', erro: 'Você não tem permissão para importar ofertas.' }
  }
  return { fase: 'concluida', resumo: textoDoResumo(resultado.resumo) }
}
