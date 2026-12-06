import type { Metadata } from 'next'
import { connection } from 'next/server'
import { BotaoLink } from '@/components/ui/Botao'
import { EstadoVazio } from '@/components/ui/Estados'
import { AcoesOferta } from '@/components/comparacao/AcoesOferta'
import { podeFavoritar } from '@/lib/acesso'
import { banco } from '@/lib/db'
import { AVISO_SOMENTE_LEITURA, MENSAGEM_SOMENTE_LEITURA, modoSomenteLeitura } from '@/lib/demo'
import { formatarCentavos } from '@/lib/dinheiro'
import { listarFavoritos } from '@/lib/favoritos'
import { lerWhatsapps } from '@/lib/fornecedores'
import { semEstoque } from '@/lib/comparacao'
import { usuarioAtual } from '@/lib/sessao'
import estilos from './favoritos.module.css'

export const metadata: Metadata = { title: 'Favoritos' }

const quantidade = new Intl.NumberFormat('pt-BR')

type Props = { searchParams: Promise<{ aviso?: string | string[] }> }

export default async function FavoritosPage({ searchParams }: Props) {
  // O perfil vem do cookie e o banco é síncrono: nada aqui pode ser pré-renderizado no build.
  await connection()
  const { aviso } = await searchParams
  const usuario = await usuarioAtual()
  if (usuario === null || !podeFavoritar(usuario)) {
    return (
      <section aria-labelledby="titulo-pagina">
        <h1 id="titulo-pagina">Favoritos</h1>
        <p>Os favoritos são do comprador. Escolha um perfil de comprador de demonstração para salvar ofertas e voltar a elas depois.</p>
        <p>
          <BotaoLink href="/entrar">Entrar como comprador</BotaoLink>
        </p>
      </section>
    )
  }

  const db = banco()
  const ofertas = listarFavoritos(db, usuario.id)
  const contexto = { podeFavoritar: true, favoritos: new Set(ofertas.map((o) => o.id)), whatsapps: lerWhatsapps(db) }

  return (
    <section aria-labelledby="titulo-pagina">
      <h1 id="titulo-pagina">Favoritos</h1>
      {aviso === AVISO_SOMENTE_LEITURA && modoSomenteLeitura() && (
        <p role="status" className="aviso" data-testid="aviso-somente-leitura">
          {MENSAGEM_SOMENTE_LEITURA}
        </p>
      )}
      {ofertas.length === 0 ? (
        <EstadoVazio
          testId="favoritos-vazio"
          titulo="Você ainda não favoritou nenhuma oferta."
          acao={<BotaoLink href="/comparar">Ver ofertas</BotaoLink>}
        >
          <p>
            Em <strong>Comparar preços</strong>, use o botão <strong>Favoritar</strong> na oferta que quiser acompanhar. Ela
            aparece aqui com o preço e o estoque de agora.
          </p>
        </EstadoVazio>
      ) : (
        <>
          <p>
            {ofertas.length === 1 ? '1 oferta salva' : `${ofertas.length} ofertas salvas`}, a mais recente primeiro. Preço e estoque são os de
            agora.
          </p>
          <ul className={estilos.lista} aria-label="Ofertas favoritas">
            {ofertas.map((oferta) => (
              <li key={oferta.id} className={estilos.item} data-testid="favorito">
                <h2 className={estilos.nome}>{oferta.nome}</h2>
                <p className="texto-suave">
                  {oferta.fornecedorNome} · {oferta.cidade}/{oferta.uf}
                </p>
                <p className={estilos.dados}>
                  <strong data-testid="preco" className={estilos.preco}>
                    {formatarCentavos(oferta.precoCentavos)}
                  </strong>
                  {semEstoque(oferta) ? (
                    <span className={estilos.semEstoque}>Sem estoque</span>
                  ) : (
                    `${quantidade.format(oferta.estoque)} ${oferta.unidade} em estoque`
                  )}
                </p>
                <AcoesOferta oferta={oferta} contexto={contexto} somenteRemover />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
