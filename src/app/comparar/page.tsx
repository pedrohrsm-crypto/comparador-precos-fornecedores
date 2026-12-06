import type { Metadata } from 'next'
import { connection } from 'next/server'
import { BotaoLink } from '@/components/ui/Botao'
import { EstadoVazio } from '@/components/ui/Estados'
import { CartaoGrupo } from '@/components/comparacao/CartaoGrupo'
import estilos from '@/components/comparacao/comparacao.module.css'
import { podeFavoritar } from '@/lib/acesso'
import { enderecoSemFiltros, filtrarGruposPorBusca, lerConsulta, ordenarGrupos, type ParametrosDaUrl } from '@/lib/busca'
import { agrupar } from '@/lib/comparacao'
import { banco } from '@/lib/db'
import { AVISO_SOMENTE_LEITURA, MENSAGEM_SOMENTE_LEITURA, modoSomenteLeitura } from '@/lib/demo'
import { idsFavoritos } from '@/lib/favoritos'
import { lerWhatsapps, listarUfs } from '@/lib/fornecedores'
import { listarCategorias } from '@/lib/ofertas/escrita'
import { lerOfertas } from '@/lib/ofertas/leitura'
import { usuarioAtual } from '@/lib/sessao'
import { FormularioBusca } from './FormularioBusca'
import { FiltrosAplicados, PainelFiltros } from './PainelFiltros'
import busca from './busca.module.css'

export const metadata: Metadata = { title: 'Comparar' }

type Props = { searchParams: Promise<ParametrosDaUrl> }

function contagem(produtos: number, ofertas: number): string {
  const p = `${produtos} ${produtos === 1 ? 'produto encontrado' : 'produtos encontrados'}`
  return `${p} · ${ofertas} ${ofertas === 1 ? 'oferta' : 'ofertas'}`
}

// Aberta a qualquer perfil, inclusive visitante sem cookie: comparar não exige escolher perfil.
export default async function CompararPage({ searchParams }: Props) {
  // O driver do banco é síncrono: sem isto a consulta rodaria no build (pré-renderização).
  await connection()
  const parametros = await searchParams
  const consulta = lerConsulta(parametros)
  const db = banco()
  const usuario = await usuarioAtual()

  const grupos = ordenarGrupos(
    filtrarGruposPorBusca(agrupar(lerOfertas(db, consulta.filtros)), consulta.busca),
    consulta.entrada.ordem,
  )
  const totalDeOfertas = grupos.reduce((soma, grupo) => soma + grupo.ofertas.length, 0)
  const contexto = {
    podeFavoritar: podeFavoritar(usuario),
    favoritos: usuario !== null && podeFavoritar(usuario) ? idsFavoritos(db, usuario.id) : new Set<number>(),
    whatsapps: lerWhatsapps(db),
  }
  const filtrando = consulta.temFiltro || consulta.busca.termos.length > 0

  return (
    <section aria-labelledby="titulo-pagina">
      <h1 id="titulo-pagina">Comparar preços</h1>
      <p>
        Cada cartão reúne as ofertas do mesmo produto, mesmo quando os fornecedores escrevem o nome de jeitos
        diferentes. A primeira linha é a mais barata; as ofertas sem estoque ficam no fim.
      </p>

      {parametros.aviso === AVISO_SOMENTE_LEITURA && modoSomenteLeitura() && (
        <p role="status" className="aviso" data-testid="aviso-somente-leitura">
          {MENSAGEM_SOMENTE_LEITURA}
        </p>
      )}

      <FormularioBusca consulta={consulta} />
      <FiltrosAplicados consulta={consulta} />

      <div className={busca.grade}>
        <div className={busca.filtros}>
          <PainelFiltros consulta={consulta} categorias={listarCategorias(db)} ufs={listarUfs(db)} />
        </div>

        <div className={busca.resultados}>
          {consulta.avisos.length > 0 && (
            <ul className={`aviso ${busca.avisos}`}>
              {consulta.avisos.map((aviso) => (
                <li key={aviso}>{aviso}</li>
              ))}
            </ul>
          )}

          <p role="status" className={busca.contagem} data-testid="contagem">
            {grupos.length === 0 ? 'Nenhum produto encontrado.' : contagem(grupos.length, totalDeOfertas)}
          </p>

          {grupos.length === 0 ? (
            <EstadoVazio
              titulo={filtrando ? 'Nenhuma oferta combina com a busca e os filtros.' : 'Nenhuma oferta publicada ainda.'}
              acao={
                filtrando ? (
                  <BotaoLink href={consulta.temFiltro ? enderecoSemFiltros(consulta.entrada) : '/comparar'} variante="secundario">
                    {consulta.temFiltro ? 'Limpar filtros' : 'Ver todos os produtos'}
                  </BotaoLink>
                ) : undefined
              }
            />
          ) : (
            <ol className={estilos.lista} aria-label="Produtos na ordem escolhida">
              {grupos.map((grupo) => (
                <li key={grupo.chave}>
                  <CartaoGrupo grupo={grupo} contexto={contexto} />
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  )
}
