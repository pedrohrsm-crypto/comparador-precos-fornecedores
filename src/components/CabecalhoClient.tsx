'use client'

import { House, LayoutDashboard, Scale, Search, Star } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import estilos from './Cabecalho.module.css'

type Item = { href: string; rotulo: string; icone: ReactNode; soCelular?: boolean }

const ICONE = { size: '1.25rem', strokeWidth: 1.75, 'aria-hidden': true } as const

/** Seção da rota atual: o item da navegação ativa e o rótulo de contexto do topo. */
function secaoDe(caminho: string): string | null {
  if (caminho === '/') return 'início'
  if (caminho.startsWith('/comparar')) return 'busca'
  if (caminho.startsWith('/favoritos')) return 'favoritos'
  if (caminho.startsWith('/fornecedor')) return 'painel'
  if (caminho.startsWith('/entrar')) return 'perfil'
  return null
}

const ativo = (href: string, caminho: string) => (href === '/' ? caminho === '/' : caminho.startsWith(href))

type PropsNav = { mostrarFavoritos: boolean; mostrarPainel: boolean }

/**
 * Navegação principal: abas de texto com sublinhado na rota ativa; no celular vira o menu inferior fixo
 * (a mesma `<nav>`, reposicionada por CSS, para não duplicar links na página).
 */
export function NavegacaoPrincipal({ mostrarFavoritos, mostrarPainel }: PropsNav) {
  const caminho = usePathname()
  const itens: Item[] = [
    { href: '/', rotulo: 'Início', icone: <House {...ICONE} />, soCelular: true },
    { href: '/comparar', rotulo: 'Comparar', icone: <Scale {...ICONE} /> },
  ]
  if (mostrarFavoritos) itens.push({ href: '/favoritos', rotulo: 'Favoritos', icone: <Star {...ICONE} /> })
  if (mostrarPainel) itens.push({ href: '/fornecedor', rotulo: 'Painel do fornecedor', icone: <LayoutDashboard {...ICONE} /> })

  return (
    <nav aria-label="Principal" className={estilos.nav}>
      <ul className={estilos.lista}>
        {itens.map((item) => (
          <li key={item.href} className={item.soCelular ? estilos.soCelular : undefined}>
            <Link href={item.href} aria-current={ativo(item.href, caminho) ? 'page' : undefined} className={estilos.aba}>
              <span className={estilos.icone}>{item.icone}</span>
              <span>{item.rotulo}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Rótulo de contexto do topo, em mono: "comparador · busca". */
export function RotuloContexto() {
  const secao = secaoDe(usePathname())
  return secao ? <span className={estilos.contexto}>comparador · {secao}</span> : null
}

/** Busca do topo (a ação principal): leva a `/comparar?q=…`. Some em `/comparar`, que tem o próprio formulário. */
export function BuscaCabecalho() {
  if (usePathname().startsWith('/comparar')) return null
  return (
    <form action="/comparar" method="get" role="search" className={estilos.busca}>
      <input
        type="search"
        name="q"
        aria-label="Pesquisar ofertas"
        placeholder="Buscar um produto"
        enterKeyHint="search"
        className={estilos.campoBusca}
      />
      <button type="submit" className={estilos.botaoBusca} aria-label="Pesquisar">
        <Search size="1.25rem" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </form>
  )
}
