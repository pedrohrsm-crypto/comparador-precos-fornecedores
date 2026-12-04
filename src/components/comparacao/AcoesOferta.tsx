import Link from 'next/link'
import { alternarFavoritoAcao } from '@/app/favoritos/acoes'
import { linkDaOferta } from '@/lib/whatsapp'
import estilos from './comparacao.module.css'
import type { ContextoComprador } from './tipos'

type OfertaDasAcoes = {
  id: number
  nome: string
  unidade: string
  precoCentavos: number
  fornecedorId: number
  fornecedorNome: string
}

type Props = {
  oferta: OfertaDasAcoes
  contexto: ContextoComprador
  /** Na lista de favoritos o botão é só "Remover". */
  somenteRemover?: boolean
}

/** Favoritar (só comprador) e Falar no WhatsApp: as duas ações de uma oferta. */
export function AcoesOferta({ oferta, contexto, somenteRemover = false }: Props) {
  const favorita = contexto.favoritos.has(oferta.id)
  const telefone = contexto.whatsapps.get(oferta.fornecedorId)
  const quem = `${oferta.nome}, de ${oferta.fornecedorNome}`
  return (
    <div className={estilos.acoes}>
      {contexto.podeFavoritar ? (
        <form action={alternarFavoritoAcao.bind(null, oferta.id)}>
          <button type="submit" className="botao botao-secundario">
            {favorita ? (somenteRemover ? 'Remover' : 'Favoritada') : 'Favoritar'}
            <span className={estilos.visualmenteOculto}>
              {favorita && !somenteRemover ? ' (clique para remover dos favoritos)' : ''}: {quem}
            </span>
          </button>
        </form>
      ) : (
        <Link href="/entrar" className={estilos.entreParaFavoritar}>
          Entre como comprador para favoritar
        </Link>
      )}
      {telefone !== undefined && (
        <a
          href={linkDaOferta(telefone, {
            fornecedorNome: oferta.fornecedorNome,
            ofertaNome: oferta.nome,
            precoCentavos: oferta.precoCentavos,
            unidade: oferta.unidade,
          })}
          target="_blank"
          rel="noopener noreferrer"
          className="botao botao-secundario"
        >
          Falar no WhatsApp
          <span className={estilos.visualmenteOculto}> com {oferta.fornecedorNome} (abre em nova aba)</span>
        </a>
      )}
    </div>
  )
}
