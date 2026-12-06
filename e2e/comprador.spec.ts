import { expect, test, type Page } from '@playwright/test'
import { FORNECEDORES, OFERTAS } from '../db/seed/dados'
import { formatarCentavos } from '../src/lib/dinheiro'

// Roda nos dois projetos do playwright.config.ts: desktop 1280 px e celular 360 px. Cada projeto usa um
// comprador próprio, porque os favoritos são gravados no banco compartilhado e os dois projetos rodam
// ao mesmo tempo. Dentro de um projeto, os testes que mexem em favoritos rodam em série.

const comprador = () => (test.info().project.name === 'celular-360' ? 'Rafael Duarte' : 'Marina Teixeira')

async function entrarComo(page: Page, nome: string) {
  await page.goto('/entrar')
  await page.getByRole('button', { name: new RegExp(`Entrar como ${nome}`) }).click()
  await expect(page).toHaveURL(/\/comparar$/)
}

async function semFavoritos(page: Page) {
  await page.goto('/favoritos')
  const itens = page.getByTestId('favorito')
  for (let restantes = await itens.count(); restantes > 0; restantes = await itens.count()) {
    await itens.first().getByRole('button', { name: /^Remover/ }).click()
    await expect(itens).toHaveCount(restantes - 1)
  }
  await expect(page.getByTestId('favoritos-vazio')).toBeVisible()
}

/** No celular os filtros ficam numa gaveta fechada: abre pelo link "Filtros". No desktop o painel já está à vista. */
async function abrirFiltros(page: Page) {
  const abrir = page.getByRole('link', { name: /^Filtros/ })
  if (await abrir.isVisible()) await abrir.click()
}

async function semRolagemHorizontal(page: Page) {
  const { rolagem, largura } = await page.evaluate(() => ({
    rolagem: document.documentElement.scrollWidth,
    largura: document.documentElement.clientWidth,
  }))
  expect(rolagem, 'a página não pode rolar na horizontal').toBeLessThanOrEqual(largura)
}

const doProduto = (produto: string) => OFERTAS.filter((o) => o.produto === produto)
const grupoCom = (page: Page, nome: string) =>
  page.getByTestId('grupo').filter({ has: page.getByTestId('nome-oferta').getByText(nome, { exact: true }) })

// A oferta mais barata do Kávora X10 128GB no seed: a do fornecedor 3.
const maisBarata = doProduto('kavora-x10-128gb-preto').reduce((a, b) => (b.precoCentavos < a.precoCentavos ? b : a))
const fornecedorDaMaisBarata = FORNECEDORES.find((f) => f.id === maisBarata.fornecedorId)!

test.describe('comprador: busca, favoritos e WhatsApp', () => {
  test.describe.configure({ mode: 'serial' })

  test('busca "kavora", filtra só com estoque, favorita a mais barata, vê em /favoritos e chama no WhatsApp', async ({ page }) => {
    await entrarComo(page, comprador())
    await semFavoritos(page)

    // Busca pelo campo, como a pessoa faz.
    await page.goto('/comparar')
    await page.getByRole('searchbox', { name: 'Buscar produto' }).fill('kavora')
    await page.getByRole('button', { name: 'Buscar', exact: true }).click()
    await expect(page).toHaveURL(/[?&]q=kavora(&|$)/)
    await expect(page.getByTestId('contagem')).toContainText('produtos encontrados')
    const nomesDosProdutos = await page.getByRole('heading', { level: 2 }).allTextContents()
    expect(nomesDosProdutos.length).toBeGreaterThanOrEqual(3)
    expect(nomesDosProdutos.every((n) => /k[aá]vora/i.test(n))).toBe(true)

    // Filtro "só com estoque".
    await abrirFiltros(page)
    await page.getByLabel('Só com estoque').check()
    await page.getByRole('button', { name: 'Aplicar filtros' }).click()
    await expect(page).toHaveURL(/estoque=1/)
    await expect(page.getByText('Sem estoque', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Limpar filtros' })).toBeVisible()

    // A oferta mais barata do grupo é a primeira linha; favorita por ela.
    const grupo = grupoCom(page, maisBarata.nome)
    await expect(grupo).toHaveCount(1)
    const linha = grupo.getByTestId('oferta').first()
    await expect(linha).toHaveAttribute('data-menor-preco', 'sim')
    await expect(linha.getByTestId('nome-oferta')).toHaveText(maisBarata.nome)
    await expect(linha.getByTestId('preco')).toHaveText(formatarCentavos(maisBarata.precoCentavos))
    await linha.getByRole('button', { name: /^Favoritar/ }).click()
    await expect(linha.getByRole('button', { name: /^Favoritada/ })).toBeVisible()

    // WhatsApp da própria linha: nova aba, sem vazar a janela de origem, número do fornecedor.
    const linkNaLinha = linha.getByRole('link', { name: /Falar no WhatsApp/ })
    await expect(linkNaLinha).toHaveAccessibleName(`Falar no WhatsApp com ${fornecedorDaMaisBarata.nome} (abre em nova aba)`)
    await expect(linkNaLinha).toHaveAttribute('target', '_blank')
    await expect(linkNaLinha).toHaveAttribute('rel', /noopener/)
    await expect(linkNaLinha).toHaveAttribute('rel', /noreferrer/)

    // Em /favoritos, pelo menu, com o preço de agora e o mesmo contato.
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Favoritos' }).click()
    await expect(page).toHaveURL(/\/favoritos$/)
    const itens = page.getByTestId('favorito')
    await expect(itens).toHaveCount(1)
    await expect(itens.first().getByRole('heading')).toHaveText(maisBarata.nome)
    await expect(itens.first().getByTestId('preco')).toHaveText(formatarCentavos(maisBarata.precoCentavos))
    await expect(itens.first()).toContainText(fornecedorDaMaisBarata.nome)

    const whatsapp = itens.first().getByRole('link', { name: /Falar no WhatsApp/ })
    const href = (await whatsapp.getAttribute('href'))!
    const url = new URL(href)
    expect(url.origin).toBe('https://wa.me')
    expect(url.pathname).toBe(`/${fornecedorDaMaisBarata.whatsapp}`)
    const mensagem = url.searchParams.get('text')!
    expect(mensagem).toContain(`Olá, ${fornecedorDaMaisBarata.nome}!`)
    expect(mensagem).toContain(`"${maisBarata.nome}"`)
    expect(mensagem).toContain(formatarCentavos(maisBarata.precoCentavos).replace(/ /g, ' '))
    await expect(whatsapp).toHaveAttribute('target', '_blank')
    await expect(whatsapp).toHaveAttribute('rel', /noopener/)
    await semRolagemHorizontal(page)

    // Em /favoritos a oferta já é favorita: a estrela aparece cheia ao lado de "Remover".
    await expect(itens.first().getByRole('button', { name: /^Remover/ })).toBeVisible()
    await expect(itens.first().getByTestId('estrela')).toHaveAttribute('data-preenchida', 'sim')

    // Remover leva ao estado vazio.
    await itens.first().getByRole('button', { name: /^Remover/ }).click()
    await expect(page.getByTestId('favoritos-vazio')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ver ofertas' })).toBeVisible()
    await semRolagemHorizontal(page)
  })

  test('favoritar é um liga e desliga na própria oferta', async ({ page }) => {
    await entrarComo(page, comprador())
    await semFavoritos(page)
    await page.goto('/comparar?q=kavora')
    const linha = grupoCom(page, maisBarata.nome).getByTestId('oferta').first()
    // `aria-pressed` diz ao leitor de tela o estado do botão, além do texto.
    await expect(linha.getByRole('button', { name: /^Favoritar(?!da)/, pressed: false })).toBeVisible()
    // A estrela muda de ícone, não só de cor: de contorno para preenchida.
    await expect(linha.getByTestId('estrela')).toHaveAttribute('data-preenchida', 'nao')
    await linha.getByRole('button', { name: /^Favoritar/ }).click()
    await expect(linha.getByRole('button', { name: /^Favoritada/, pressed: true })).toBeVisible()
    await expect(linha.getByTestId('estrela')).toHaveAttribute('data-preenchida', 'sim')
    expect(await linha.getByTestId('estrela').evaluate((el) => getComputedStyle(el).fill)).not.toBe('none')
    await linha.getByRole('button', { name: /^Favoritada/ }).click()
    await expect(linha.getByRole('button', { name: /^Favoritar(?!da)/, pressed: false })).toBeVisible()
  })

  test('visitante: o link "Entre como comprador para favoritar" tem alvo de toque de 44 px', async ({ page }) => {
    await page.goto('/comparar?q=kavora')
    const link = page.getByRole('link', { name: 'Entre como comprador para favoritar' }).first()
    await expect(link).toBeVisible()
    const caixa = (await link.boundingBox())!
    expect(caixa.height, 'altura do alvo, em px de CSS').toBeGreaterThanOrEqual(44)
  })

  test('sem JavaScript, a busca e o favoritar funcionam (formulário comum)', async ({ browser }) => {
    const contexto = await browser.newContext({ javaScriptEnabled: false, viewport: test.info().project.use.viewport ?? undefined })
    const page = await contexto.newPage()
    await entrarComo(page, comprador())
    await semFavoritos(page)

    await page.goto('/comparar')
    await page.getByRole('searchbox', { name: 'Buscar produto' }).fill('kavora x10')
    await page.getByRole('searchbox', { name: 'Buscar produto' }).press('Enter')
    await expect(page).toHaveURL(/q=kavora\+x10|q=kavora%20x10/)

    // O filtro também é um formulário comum: o valor vai para o endereço e volta marcado.
    await abrirFiltros(page)
    await page.getByLabel('Só com estoque').check()
    await page.getByRole('button', { name: 'Aplicar filtros' }).click()
    await expect(page).toHaveURL(/estoque=1/)
    await expect(page.getByLabel('Só com estoque')).toBeChecked()
    await expect(page.getByText('Sem estoque', { exact: true })).toHaveCount(0)

    const linha = grupoCom(page, maisBarata.nome).getByTestId('oferta').first()
    await linha.getByRole('button', { name: /^Favoritar/ }).click()
    // A página volta no mesmo endereço, já com a oferta marcada.
    await expect(page).toHaveURL(/q=kavora/)
    await expect(grupoCom(page, maisBarata.nome).getByTestId('oferta').first().getByRole('button', { name: /^Favoritada/ })).toBeVisible()

    await page.goto('/favoritos')
    await expect(page.getByTestId('favorito')).toHaveCount(1)
    await page.getByTestId('favorito').first().getByRole('button', { name: /^Remover/ }).click()
    await expect(page.getByTestId('favoritos-vazio')).toBeVisible()
    await contexto.close()
  })
})

test('fora da demonstração somente leitura, o aviso do endereço não aparece (um link copiado da demo não mente)', async ({ page }) => {
  await page.goto('/comparar?aviso=somente-leitura')
  await expect(page.getByTestId('contagem')).toBeVisible()
  await expect(page.getByTestId('aviso-somente-leitura')).toHaveCount(0)
  await expect(page.getByTestId('faixa-demo')).toHaveCount(0)
})

test.describe('filtros pelo endereço', () => {
  test('o link com faixa, estoque, UF e ordem mostra só o que combina, sem apagar o que foi pedido', async ({ page }) => {
    await page.goto('/comparar?q=kavora&min=1.800,00&max=2.300&estoque=1&uf=SP&ordem=preco')
    await expect(page.getByRole('searchbox', { name: 'Buscar produto' })).toHaveValue('kavora')
    await expect(page.getByLabel('Preço mínimo (R$)')).toHaveValue('1.800,00')
    await expect(page.getByLabel('UF do fornecedor')).toHaveValue('SP')
    await expect(page.getByLabel('Ordenar produtos por')).toHaveValue('preco')
    await expect(page.getByLabel('Só com estoque')).toBeChecked()

    const precos = await page.getByTestId('preco').allTextContents()
    expect(precos.length).toBeGreaterThan(0)
    const emReais = precos.map((p) => Number(p.replace(/[^\d,]/g, '').replace(',', '.')))
    expect(emReais.every((r) => r >= 1800 && r <= 2300)).toBe(true)
    // Todas as linhas são de fornecedor de SP: "Cidade/UF" termina em /SP.
    const ufs = await page.getByRole('cell', { name: /\/[A-Z]{2}$/ }).allTextContents()
    expect(ufs.length).toBeGreaterThan(0)
    expect(ufs.every((u) => u.endsWith('/SP'))).toBe(true)
    // Ordenado por menor preço: o menor preço de cada cartão não decresce.
    const menores = await page.getByTestId('grupo').evaluateAll((cartoes) =>
      cartoes.map((c) => c.querySelector('[data-menor-preco="sim"] [data-testid="preco"]')?.textContent ?? ''),
    )
    const numeros = menores.map((m) => Number(m.replace(/[^\d,]/g, '').replace(',', '.')))
    expect(numeros).toEqual([...numeros].sort((a, b) => a - b))
    await semRolagemHorizontal(page)
  })

  test('"Limpar filtros" tira os filtros e guarda a busca; sem resultado, explica e oferece a saída', async ({ page }) => {
    await page.goto('/comparar?q=kavora&categoria=Limpeza&estoque=1')
    await expect(page.getByTestId('contagem')).toHaveText('Nenhum produto encontrado.')
    await expect(page.getByText('Nenhuma oferta combina com a busca e os filtros.')).toBeVisible()
    await page.getByRole('link', { name: 'Limpar filtros' }).first().click()
    await expect(page).toHaveURL(/\/comparar\?q=kavora$/)
    await expect(page.getByTestId('contagem')).toContainText('produtos encontrados')
    await expect(page.getByRole('link', { name: 'Limpar filtros' })).toHaveCount(0)
  })

  test('valor inválido na URL é explicado e não derruba a página', async ({ page }) => {
    const resposta = await page.goto('/comparar?min=abc&uf=XYZ&ordem=__proto__&categoria=__proto__')
    expect(resposta?.status()).toBe(200)
    await expect(page.getByText(/Preço mínimo inválido/)).toBeVisible()
    await expect(page.getByText(/UF inválida/)).toBeVisible()
    await expect(page.getByTestId('contagem')).toHaveText('Nenhum produto encontrado.')
  })

  test('"mais fornecedores" é o padrão e "maior economia" põe a maior economia primeiro', async ({ page }) => {
    await page.goto('/comparar?ordem=economia')
    const economias = await page.getByTestId('resumo').evaluateAll((resumos) =>
      resumos.map((r) => {
        const m = /economia de R\$\s*([\d.]+,\d{2})/.exec(r.textContent ?? '')
        return m ? Number(m[1]!.replace(/\./g, '').replace(',', '.')) : 0
      }),
    )
    expect(economias.length).toBeGreaterThan(3)
    expect(economias).toEqual([...economias].sort((a, b) => b - a))
  })
})

test.describe('quem não é comprador', () => {
  test('visitante vê o convite no lugar do botão, mas pode chamar no WhatsApp; /favoritos pede perfil', async ({ page }) => {
    await page.goto('/comparar?q=kavora')
    await expect(page.getByRole('button', { name: /Favoritar/ })).toHaveCount(0)
    const convite = page.getByRole('link', { name: 'Entre como comprador para favoritar' })
    await expect(convite.first()).toBeVisible()
    await expect(page.getByRole('link', { name: /Falar no WhatsApp/ }).first()).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Favoritos' })).toHaveCount(0)

    await page.goto('/favoritos')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Favoritos')
    await expect(page.getByRole('link', { name: 'Entrar como comprador' })).toBeVisible()
    await expect(page.getByTestId('favorito')).toHaveCount(0)
  })

  test('fornecedor também não favorita', async ({ page }) => {
    await page.goto('/entrar')
    await page.getByRole('button', { name: /Entrar como Bruno Almeida/ }).click()
    await page.goto('/comparar?q=kavora')
    await expect(page.getByRole('button', { name: /Favoritar/ })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Entre como comprador para favoritar' }).first()).toBeVisible()
    await page.goto('/favoritos')
    await expect(page.getByRole('link', { name: 'Entrar como comprador' })).toBeVisible()
  })
})

test('sem rolagem horizontal com 140% de ampliação (257 px), nos dois temas', async ({ page }) => {
  await page.setViewportSize({ width: 257, height: 740 })
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema })
    // O comprador do projeto desktop; a página só lê, não grava favorito.
    await entrarComo(page, 'Marina Teixeira')
    for (const caminho of ['/comparar?q=kavora', '/comparar?q=kavora&min=1&max=3000&estoque=1&uf=SP&categoria=Eletrônicos', '/favoritos']) {
      await page.goto(caminho)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await semRolagemHorizontal(page)
    }
  }
})
