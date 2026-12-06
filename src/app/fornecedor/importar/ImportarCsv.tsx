'use client'

import { CircleAlert, Plus, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { useActionState, useRef, useState } from 'react'
import { Aviso } from '@/components/ui/Aviso'
import { Botao } from '@/components/ui/Botao'
import { Campo } from '@/components/ui/Campo'
import { formatarCentavos } from '@/lib/dinheiro'
import { CABECALHO_COM_MARCA, erroDeTamanho, LIMITE_LINHAS } from '@/lib/csv/ofertas'
import estilos from '../fornecedor.module.css'
import { Mensagem } from '../Mensagem'
import { importarCsv } from './acoes'
import { ESTADO_INICIAL } from './estado'

/** A situação de uma linha válida: o texto diz o que vai acontecer, o ícone repete sem depender da cor. */
const SITUACAO = {
  nova: { rotulo: 'nova', Icone: Plus, classe: estilos.etiquetaNova },
  atualiza: { rotulo: 'atualiza', Icone: RefreshCw, classe: estilos.etiquetaAtualiza },
} as const

function EtiquetaDaSituacao({ status }: { status: keyof typeof SITUACAO }) {
  const { Icone, rotulo, classe } = SITUACAO[status]
  return (
    <span className={`${estilos.etiqueta} ${classe}`}>
      <Icone aria-hidden="true" size="0.875rem" strokeWidth={2} />
      {rotulo}
    </span>
  )
}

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
        <Campo
          id="campo-arquivo"
          name="arquivo"
          type="file"
          accept=".csv,text/csv"
          required
          onChange={aoEscolherArquivo}
          rotulo="Arquivo CSV"
          erro={erroDoArquivo ?? undefined}
          dica={
            <>
              Até 1 MB e {LIMITE_LINHAS.toLocaleString('pt-BR')} linhas. Cabeçalho: <code>{CABECALHO_COM_MARCA}</code> (a coluna marca é opcional).
              Aceita <code>;</code> ou <code>,</code> como separador e preço <code>12,90</code> ou <code>12.90</code>.
            </>
          }
        />
        <div>
          <Botao type="submit" disabled={pendente}>
            {pendente ? 'Lendo…' : 'Pré-visualizar'}
          </Botao>
        </div>
      </form>

      <div aria-live="polite">
        {estado.fase === 'erro' && (
          <div className={estilos.previa}>
            <Mensagem tipo="erro">{estado.erro}</Mensagem>
          </div>
        )}

        {estado.fase === 'concluida' && (
          <div className={estilos.previa}>
            <Mensagem tipo="sucesso">Importação concluída: {estado.resumo}.</Mensagem>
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
            <div className={`${estilos.moldura} ${estilos.rolagem}`}>
              <table className={estilos.tabela}>
                <caption className={estilos.somenteLeitor}>O que cada linha do arquivo vai virar</caption>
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
                  {estado.linhas.map((linha) =>
                    linha.status === 'erro' ? (
                      // Linha com erro: borda esquerda vermelha de 3 px, ícone e a mensagem na própria linha.
                      <tr key={linha.numero} className={estilos.linhaErro} data-situacao="erro">
                        <td data-rotulo="Linha" className={estilos.dado}>
                          {linha.numero}
                        </td>
                        <td data-rotulo="Situação" colSpan={6}>
                          <span className={estilos.situacaoErro}>
                            <CircleAlert aria-hidden="true" size="1.25rem" strokeWidth={1.75} />
                            <span>erro: {linha.erro}</span>
                          </span>
                        </td>
                      </tr>
                    ) : (
                      <tr key={linha.numero} data-situacao={linha.status}>
                        <td data-rotulo="Linha" className={estilos.dado}>
                          {linha.numero}
                        </td>
                        <td data-rotulo="Situação">
                          <EtiquetaDaSituacao status={linha.status} />
                        </td>
                        <td data-rotulo="Nome" className={estilos.dado}>
                          {linha.oferta.nome}
                        </td>
                        <td data-rotulo="Marca">
                          {linha.oferta.marca === undefined && linha.status === 'atualiza'
                            ? 'mantém a atual'
                            : (linha.oferta.marca ?? '—')}
                        </td>
                        <td data-rotulo="Categoria">{linha.oferta.categoria}</td>
                        <td data-rotulo="Preço" className={`${estilos.numero} ${estilos.dado}`}>
                          {formatarCentavos(linha.oferta.precoCentavos)} / {linha.oferta.unidade}
                        </td>
                        <td data-rotulo="Estoque" className={`${estilos.numero} ${estilos.dado}`}>
                          {linha.oferta.estoque}
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>

            {estado.aGravar > 0 ? (
              <form action={confirmar} className={estilos.previa}>
                <input type="hidden" name="acao" value="confirmar" />
                <Botao type="submit" disabled={pendente}>
                  {pendente ? 'Gravando…' : `Confirmar importação de ${estado.aGravar === 1 ? '1 linha' : `${estado.aGravar} linhas`}`}
                </Botao>
              </form>
            ) : (
              <Aviso>Nenhuma linha válida para gravar. Corrija o arquivo e envie de novo.</Aviso>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
