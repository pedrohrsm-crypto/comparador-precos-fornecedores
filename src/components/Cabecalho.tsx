import Link from 'next/link'
import { podeFavoritar } from '@/lib/acesso'
import type { Usuario } from '@/lib/sessao'
import estilos from './Cabecalho.module.css'

type Props = { usuario: Usuario | null }

/** Cabeçalho do app: marca, navegação por papel e o perfil de demonstração em uso. */
export function Cabecalho({ usuario }: Props) {
  return (
    <header className={estilos.cabecalho}>
      <div className={estilos.faixa}>
        <Link href="/" className={estilos.marca}>
          Comparador de Preços
        </Link>

        <nav aria-label="Principal" className={estilos.nav}>
          <ul className={estilos.lista}>
            <li>
              <Link href="/comparar">Comparar</Link>
            </li>
            {podeFavoritar(usuario) && (
              <li>
                <Link href="/favoritos">Favoritos</Link>
              </li>
            )}
            {usuario?.papel === 'fornecedor' && (
              <li>
                <Link href="/fornecedor">Painel do fornecedor</Link>
              </li>
            )}
          </ul>
        </nav>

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
      </div>
    </header>
  )
}
