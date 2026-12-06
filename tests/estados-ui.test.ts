// Os estados do guia (vazio, erro, carregando) ficam em componentes únicos; aqui conferimos o que a pessoa lê.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EstadoErro } from '../src/components/ui/ErroDaRota'
import { EstadoVazio } from '../src/components/ui/Estados'

describe('estados da interface', () => {
  it('erro: uma frase, o botão "Tentar de novo" e anúncio imediato (role=alert)', () => {
    const html = renderToStaticMarkup(createElement(EstadoErro, { aoTentar: () => undefined }))
    expect(html).toContain('role="alert"')
    expect(html).toContain('Não foi possível carregar esta tela.')
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>.*Tentar de novo<\/button>/)
  })

  it('vazio: título, texto e a saída oferecida', () => {
    const html = renderToStaticMarkup(
      createElement(EstadoVazio, { titulo: 'Nada por aqui.', acao: createElement('a', { href: '/comparar' }, 'Ver ofertas'), testId: 'vazio' }),
    )
    expect(html).toContain('Nada por aqui.')
    expect(html).toContain('href="/comparar"')
    expect(html).toContain('data-testid="vazio"')
  })

  it('vazio: o ícone passado no lugar da lupa é o que aparece', () => {
    const html = renderToStaticMarkup(createElement(EstadoVazio, { titulo: 'Sem ofertas.', icone: createElement('svg', { 'data-icone': 'caixa' }) }))
    expect(html).toContain('data-icone="caixa"')
    expect(html).not.toContain('lucide-search-x')
  })
})
