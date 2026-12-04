'use client'

import Link from 'next/link'
import { useActionState, useRef, useState } from 'react'
import { formatarCentavos } from '@/lib/dinheiro'
import { CABECALHO_COM_MARCA, erroDeTamanho, LIMITE_LINHAS } from '@/lib/csv/ofertas'
import estilos from '../fornecedor.module.css'
import { importarCsv } from './acoes'
import { ESTADO_INICIAL } from './estado'

const ROTULO_DO_STATUS = { nova: 'nova', atualiza: 'atualiza', erro: 'erro' } as const
const CLASSE_DO_STATUS = {
  nova: estilos['etiqueta-nova'],
  atualiza: estilos['etiqueta-atualiza'],
  erro: estilos['etiqueta-erro'],
} as const

export function ImportarCsv() {
  const [estado, formAction, pendente] = useActionState(importarCsv, ESTADO_INICIAL)
  const [erroDoArquivo, setErroDoArquivo] = useState<string | null>(null)
  // O arquivo que gerou a pré-visualização atual. O React limpa o campo de arquivo depois de cada envio e a
  // confirmação precisa do mesmo arquivo: guardamos o objeto e o reenviamos (o servidor lê e valida de novo).
  const arquivoDaPrevia = useRef<File | null>(null)

  // O corpo de uma Server Action tem teto de 1 MiB: um arquivo maior que o limite do produto seria
  // barrado pelo framework sem mensagem amigável. Por isso conferimos o tamanho já na escolha do arquivo.
  function aoEscolherArquivo(evento: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0]
    const mensagem = (arquivo && erroDeTamanho(arquivo.size)) || ''
    evento.target.setCustomValidity(mensagem)
    setErroDoArquivo(mensagem || null)
  }

  function previsualizar(formData: FormData) {
    const arquivo = formData.get('arquivo')
    arquivoDaPrevia.current = arquivo instanceof File ? arquivo : null
    formAction(formData)
  }

  function confirmar(formData: FormData) {
    if (arquivoDaPrevia.current) formData.set('arquivo', arquivoDaPrevia.current)
    formAction(formData)
  }

  return (
    <div>
      <form action={previsualizar} className={estilos.formulario}>
        <input type="hidden" name="acao" value="previsualizar" />
        <div className={estilos.campo}>
          <label htmlFor="campo-arquivo">Arquivo CSV</label>
          <input
            id="campo-arquivo"
            name="arquivo"
            type="file"
            accept=".csv,text/csv"
            required
            onChange={aoEscolherArquivo}
            aria-describedby="dica-arquivo"
            aria-invalid={erroDoArquivo ? true : undefined}
          />
          <p id="dica-arquivo" className={estilos.dica}>
            Até 1 MB e {LIMITE_LINHAS.toLocaleString('pt-BR')} linhas. Cabeçalho: <code>{CABECALHO_COM_MARCA}</code> (a coluna marca é opcional).
            Aceita <code>;</code> ou <code>,</code> como separador e preço <code>12,90</code> ou <code>12.90</code>.
          </p>
          {erroDoArquivo && <p className={estilos.erro}>{erroDoArquivo}</p>}
        </div>
        <div>
          <button type="submit" className="botao" disabled={pendente}>
            {pendente ? 'Lendo…' : 'Pré-visualizar'}
          </button>
        </div>
      </form>

      <div aria-live="polite">
        {estado.fase === 'erro' && (
          <p role="alert" className={`${estilos['mensagem-erro']} ${estilos.previa}`}>
            {estado.erro}
          </p>
        )}

        {estado.fase === 'concluida' && (
          <div className={estilos.previa}>
            <p role="status" className={estilos.mensagem}>
              Importação concluída: {estado.resumo}.
            </p>
            <p>
              <Link href="/fornecedor">Ver minhas ofertas</Link>
            </p>
          </div>
        )}

        {estado.fase === 'previa' && (
          <section className={estilos.previa} aria-labelledby="titulo-previa">
            <h2 id="titulo-previa">Pré-visualização</h2>
            <p>
              Resultado: <strong>{estado.resumo}</strong>. As linhas com erro não serão gravadas; nada é excluído.
            </p>
            <div className={estilos.rolagem}>
              <table className={estilos.tabela}>
                <caption className={estilos['somente-leitor']}>O que cada linha do arquivo vai virar</caption>
                <thead>
                  <tr>
                    <th scope="col">Linha</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Nome</th>
                    <th scope="col">Marca</th>
                    <th scope="col">Categoria</th>
                    <th scope="col" className={estilos.numero}>
                      Preço
                    </th>
                    <th scope="col" className={estilos.numero}>
                      Estoque
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {estado.linhas.map((linha) => (
                    <tr key={linha.numero}>
                      <td data-rotulo="Linha">{linha.numero}</td>
                      {linha.status === 'erro' ? (
                        <td data-rotulo="Situação" colSpan={6}>
                          <span className={`${estilos.etiqueta} ${CLASSE_DO_STATUS.erro}`}>
                            {ROTULO_DO_STATUS.erro}: {linha.erro}
                          </span>
                        </td>
                      ) : (
                        <>
                          <td data-rotulo="Situação">
                            <span className={`${estilos.etiqueta} ${CLASSE_DO_STATUS[linha.status]}`}>
                              {ROTULO_DO_STATUS[linha.status]}
                            </span>
                          </td>
                          <td data-rotulo="Nome">{linha.oferta.nome}</td>
                          <td data-rotulo="Marca">
                            {linha.oferta.marca === undefined && linha.status === 'atualiza'
                              ? 'mantém a atual'
                              : (linha.oferta.marca ?? '—')}
                          </td>
                          <td data-rotulo="Categoria">{linha.oferta.categoria}</td>
                          <td data-rotulo="Preço" className={estilos.numero}>
                            {formatarCentavos(linha.oferta.precoCentavos)} / {linha.oferta.unidade}
                          </td>
                          <td data-rotulo="Estoque" className={estilos.numero}>
                            {linha.oferta.estoque}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {estado.aGravar > 0 ? (
              <form action={confirmar} className={estilos.previa}>
                <input type="hidden" name="acao" value="confirmar" />
                <button type="submit" className="botao" disabled={pendente}>
                  {pendente ? 'Gravando…' : `Confirmar importação de ${estado.aGravar === 1 ? '1 linha' : `${estado.aGravar} linhas`}`}
                </button>
              </form>
            ) : (
              <p className="aviso">Nenhuma linha válida para gravar. Corrija o arquivo e envie de novo.</p>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
