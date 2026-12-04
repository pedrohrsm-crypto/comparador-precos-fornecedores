// Demonstração pública somente leitura (decisão do Maestro dos MVPs, D4: sem banco online e sem dado de visitante).
// A regra mora aqui: quem grava no domínio (favoritos e ofertas) pergunta a `modoSomenteLeitura`, e as telas
// usam o mesmo texto. A migração e o seed de inicialização gravam por outro caminho (`db/migrar`) e não passam por aqui.

/** Verdadeiro com `DEMO_SOMENTE_LEITURA=1` ou na Vercel (`VERCEL=1`, definida pela própria plataforma). */
export function modoSomenteLeitura(env: Record<string, string | undefined> = process.env): boolean {
  return env.DEMO_SOMENTE_LEITURA === '1' || env.VERCEL === '1'
}

export const MENSAGEM_SOMENTE_LEITURA =
  'Esta é uma demonstração somente leitura: rode o projeto localmente para cadastrar, importar e favoritar.'

/** Valor do parâmetro `?aviso=` que as páginas lêem para repetir a mensagem depois de uma ação barrada. */
export const AVISO_SOMENTE_LEITURA = 'somente-leitura'

/**
 * Endereço para voltar depois de uma ação barrada: a página de onde veio o clique (`referer`), se for do mesmo
 * site, com `?aviso=somente-leitura`. Sem referer válido, `padrao`. Nunca devolve endereço de outro site.
 */
export function enderecoComAviso(referer: string | null, host: string | null, padrao: string): string {
  const comAviso = (url: URL) => {
    url.searchParams.set('aviso', AVISO_SOMENTE_LEITURA)
    return `${url.pathname}${url.search}`
  }
  if (referer === null || host === null) return comAviso(new URL(padrao, 'http://local'))
  try {
    const url = new URL(referer)
    // `//x` e `/\x` são endereços de outro site para o navegador: só vale caminho que começa com uma barra e um caractere comum.
    const caminhoLocal = /^\/(?![/\\])/.test(url.pathname)
    return url.host === host && caminhoLocal ? comAviso(url) : comAviso(new URL(padrao, 'http://local'))
  } catch {
    return comAviso(new URL(padrao, 'http://local'))
  }
}
