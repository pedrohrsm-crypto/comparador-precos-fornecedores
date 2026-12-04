import { expect, test, type Page } from '@playwright/test'
import { OFERTAS } from '../db/seed/dados'
import { formatarCentavos } from '../src/lib/dinheiro'

// Roda nos dois projetos do playwright.config.ts: desktop 1280 px e celular 360 px.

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

test('visitante sem perfil abre /comparar e vê o Nébula X10 128GB agrupado, do mais barato ao mais caro', async ({
  page,
  context,
}) => {
  expect(await context.cookies()).toEqual([])
  const resposta = await page.goto('/comparar')
  expect(resposta?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comparar preços')
  await expect(page.getByTestId('perfil-atual')).toContainText('Escolher perfil')

  const x10de128 = doProduto('nebula-x10-128gb-preto')
  const grupo = grupoCom(page, 'NEBULA X-10 128GB PRETO')
  await expect(grupo).toHaveCount(1)

  // Todas as grafias do seed juntas, e só elas.
  const nomes = await grupo.getByTestId('nome-oferta').allTextContents()
  expect(nomes.map((n) => n.trim()).sort()).toEqual(x10de128.map((o) => o.nome).sort())

  // Primeira linha é a mais barata, destacada com texto (não só cor).
  const precos = x10de128.map((o) => o.precoCentavos)
  const linhas = grupo.getByTestId('oferta')
  await expect(linhas.first().getByTestId('preco')).toHaveText(formatarCentavos(Math.min(...precos)))
  await expect(linhas.first()).toHaveAttribute('data-menor-preco', 'sim')
  await expect(linhas.first()).toContainText('Menor preço')
  await expect(grupo.getByText('Menor preço', { exact: true })).toHaveCount(1)
  const textos = await grupo.getByTestId('preco').allTextContents()
  expect(textos).toEqual([...precos].sort((a, b) => a - b).map(formatarCentavos))

  // Economia em relação ao maior preço.
  const economia = Math.max(...precos) - Math.min(...precos)
  await expect(grupo.getByTestId('resumo')).toContainText(`economia de ${formatarCentavos(economia)}`)

  await semRolagemHorizontal(page)
})

test('os "quase iguais" ficam em outros grupos: 256GB e X11', async ({ page }) => {
  await page.goto('/comparar')
  const de128 = grupoCom(page, 'NEBULA X-10 128GB PRETO')
  await expect(de128).toHaveCount(1)
  await expect(de128).not.toContainText('256')
  await expect(de128).not.toContainText('X11')
  await expect(de128).not.toContainText('X-11')

  for (const produto of ['nebula-x10-256gb-preto', 'nebula-x11-128gb-preto']) {
    const ofertas = doProduto(produto)
    const grupo = grupoCom(page, ofertas[0]!.nome)
    await expect(grupo, produto).toHaveCount(1)
    const nomes = await grupo.getByTestId('nome-oferta').allTextContents()
    expect(nomes.map((n) => n.trim()).sort(), produto).toEqual(ofertas.map((o) => o.nome).sort())
  }
})

test('tabela com cabeçalho na tela larga; cartões empilhados abaixo de 640 px', async ({ page }) => {
  await page.goto('/comparar')
  const grupo = grupoCom(page, 'NEBULA X-10 128GB PRETO')
  const tabela = grupo.getByRole('table')
  await expect(tabela.getByRole('columnheader')).toHaveText([
    'Fornecedor',
    'Cidade/UF',
    'Como o fornecedor escreveu',
    'Preço',
    'Estoque',
    'Ações',
  ])
  const largura = page.viewportSize()!.width
  const display = await grupo.getByTestId('oferta').first().evaluate((el) => getComputedStyle(el).display)
  expect(display).toBe(largura < 640 ? 'block' : 'table-row')
  if (largura < 640) {
    const rotulo = await grupo
      .getByTestId('preco')
      .first()
      .evaluate((el) => getComputedStyle(el.closest('td')!, '::before').content)
    // `attr(data-rotulo) / ''`: o rótulo aparece na tela, com texto alternativo vazio para o leitor de tela.
    expect(rotulo).toMatch(/^"Preço"/)
  }
  await semRolagemHorizontal(page)
})

test('comprador com perfil vê a mesma comparação', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Entrar como Marina Teixeira/ }).click()
  await expect(page).toHaveURL(/\/comparar$/)
  await expect(grupoCom(page, 'NEBULA X-10 128GB PRETO')).toHaveCount(1)
  // O banco do e2e é compartilhado com a frente do fornecedor, que cria e importa ofertas em paralelo:
  // não conte os grupos da página; confira que cada produto do seed tem todas as grafias num grupo só.
  for (const produto of new Set(OFERTAS.map((o) => o.produto))) {
    const nomes = doProduto(produto).map((o) => o.nome)
    const grupo = grupoCom(page, nomes[0]!)
    await expect(grupo, produto).toHaveCount(1)
    const noGrupo = (await grupo.getByTestId('nome-oferta').allTextContents()).map((n) => n.trim())
    expect(noGrupo, produto).toEqual(expect.arrayContaining(nomes))
  }
})
