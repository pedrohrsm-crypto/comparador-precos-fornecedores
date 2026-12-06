import { expect, test, type Page } from '@playwright/test'

// Frente visual-comprador (#21): o cartão de produto, os chips de filtro e a gaveta de /comparar.
// Roda nos dois projetos (desktop 1280 px e celular 360 px). Só lê: não grava favorito.

const celular = () => (test.info().project.use.viewport?.width ?? 1280) < 640

async function abrirFiltros(page: Page) {
  const abrir = page.getByRole('link', { name: /^Filtros/ })
  if (await abrir.isVisible()) await abrir.click()
}

test.describe('cartão de produto', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/comparar?q=kavora')
  })

  test('só a 1ª linha leva o selo "Menor preço" e a economia "− R$ X (Y%)", em verde', async ({ page }) => {
    const grupo = page.getByTestId('grupo').first()
    const linhas = grupo.getByTestId('oferta')
    expect(await linhas.count()).toBeGreaterThan(1)
    await expect(linhas.first().getByText('Menor preço', { exact: true })).toHaveCount(1)
    await expect(linhas.first().getByTestId('economia-linha')).toHaveText(/^− R\$\s[\d.]+,\d{2} \(\d+%\)$/)
    await expect(grupo.getByTestId('economia-linha')).toHaveCount(1)
    await expect(grupo.getByText('Menor preço', { exact: true })).toHaveCount(1)
    const cor = await linhas.first().getByTestId('economia-linha').evaluate((el) => getComputedStyle(el).color)
    expect(cor).toBe('rgb(11, 110, 79)') // --cor-economia no tema claro
  })

  test('a grafia original e o preço da linha ficam em fonte monoespaçada; o título do produto, em sans', async ({ page }) => {
    const grupo = page.getByTestId('grupo').first()
    const linha = grupo.getByTestId('oferta').first()
    const familia = (alvo: ReturnType<Page['locator']>) => alvo.evaluate((el) => getComputedStyle(el).fontFamily)
    expect(await familia(linha.getByTestId('nome-oferta'))).toMatch(/IBM Plex Mono/)
    expect(await familia(linha.getByTestId('preco'))).toMatch(/IBM Plex Mono/)
    expect(await familia(grupo.getByRole('heading', { level: 2 }))).not.toMatch(/Mono/i)
  })

  test('o botão de conversa leva o ícone de balão genérico, sem marca de mensageiro', async ({ page }) => {
    const link = page.getByRole('link', { name: /Falar no WhatsApp/ }).first()
    await expect(link.locator('svg.lucide-message-circle')).toHaveCount(1)
    await expect(link.locator('img')).toHaveCount(0)
  })
})

test.describe('filtros em chips', () => {
  test('preço mínimo inválido na URL vira aviso, não chip nem contador de filtro aplicado', async ({ page }) => {
    await page.goto('/comparar?min=abc')
    await expect(page.getByText(/Preço mínimo inválido/)).toBeVisible()
    await expect(page.getByText('a partir de R$ abc')).toHaveCount(0)
    await expect(page.getByRole('list', { name: 'Filtros aplicados' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /^Filtros.*aplicados/ })).toHaveCount(0)
  })

  test('o chip de categoria marcado fica em tinta cheio, vai para o endereço e "Limpar filtros" aparece', async ({ page }) => {
    await page.goto('/comparar')
    await expect(page.getByRole('link', { name: 'Limpar filtros' })).toHaveCount(0)
    await abrirFiltros(page)
    await page.getByLabel('Eletrônicos', { exact: true }).check()
    await page.getByRole('button', { name: 'Aplicar filtros' }).click()
    await expect(page).toHaveURL(/categoria=Eletr%C3%B4nicos/)
    await expect(page.getByLabel('Eletrônicos', { exact: true })).toBeChecked()
    await expect(page.getByRole('link', { name: 'Limpar filtros' })).toBeVisible()
    await expect(page.getByRole('list', { name: 'Filtros aplicados' })).toContainText('Eletrônicos')
    // O chip ativo: fundo tinta (tema claro), texto papel.
    await abrirFiltros(page)
    const chip = page.locator('label').filter({ hasText: /^Eletrônicos$/ })
    expect(await chip.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(20, 33, 61)')
  })

  test('sem JavaScript: no celular a gaveta abre e fecha pelo endereço; no desktop o painel já está à vista', async ({ browser }) => {
    const contexto = await browser.newContext({ javaScriptEnabled: false, viewport: test.info().project.use.viewport ?? undefined })
    const page = await contexto.newPage()
    await page.goto('/comparar?q=kavora')
    const painel = page.getByRole('complementary', { name: 'Filtros' })
    if (!celular()) {
      await expect(painel).toBeVisible()
      await expect(page.getByRole('link', { name: /^Filtros/ })).toBeHidden()
      await contexto.close()
      return
    }
    await expect(painel).toBeHidden()
    await page.getByRole('link', { name: /^Filtros/ }).click()
    await expect(painel).toBeVisible()
    // Folha inferior: encosta no rodapé da janela.
    const caixa = (await painel.locator('div').nth(0).boundingBox())!
    expect(Math.round(caixa.y + caixa.height)).toBe(740)
    await painel.getByRole('link', { name: 'Fechar', exact: true }).click()
    await expect(painel).toBeHidden()

    await page.getByRole('link', { name: /^Filtros/ }).click()
    await page.getByLabel('Só com estoque').check()
    await page.getByRole('button', { name: 'Aplicar filtros' }).click()
    await expect(page).toHaveURL(/estoque=1/)
    await expect(painel).toBeHidden()
    await expect(page.getByRole('link', { name: 'Limpar filtros' })).toBeVisible()
    await contexto.close()
  })
})
