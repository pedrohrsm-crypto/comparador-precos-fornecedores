import Link from 'next/link'
import { podeFavoritar } from '@/lib/acesso'
import type { Usuario } from '@/lib/sessao'
import estilos from './Cabecalho.module.css'
import { BuscaCabecalho, NavegacaoPrincipal, RotuloContexto } from './CabecalhoClient'

type Props = { usuario: Usuario | null }

/** Topo fixo do app: marca com rótulo de contexto, busca ao centro, navegação por papel e o perfil de demonstração. */
export function Cabecalho({ usuario }: Props) {
  return (
    <header className={estilos.cabecalho}>
      <div className={estilos.faixa}>
        <div className={estilos.identidade}>
          <Link href="/" className={estilos.marca}>
            Comparador de Preços
          </Link>
          <RotuloContexto />
        </div>

        <BuscaCabecalho />

        <div className={estilos.perfil} data-testid="perfil-atual">
          {usuario ? (
            <>
              <span>
                <span className={estilos.rotulo}>{usuario.papel === 'comprador' ? 'Comprador' : 'Fornecedor'}:</span>{' '}
                <strong>{usuario.nome}</strong>
                {usuario.fornecedorNome && <span className={estilos.rotulo}> · {usuario.fornecedorNome}</span>}
              </span>
              <Link href="/entrar">Trocar perfil</Link>
            </>
          ) : (
            <Link href="/entrar">Escolher perfil</Link>
          )}
        </div>

        <NavegacaoPrincipal mostrarFavoritos={podeFavoritar(usuario)} mostrarPainel={usuario?.papel === 'fornecedor'} />
      </div>
    </header>
  )
}
