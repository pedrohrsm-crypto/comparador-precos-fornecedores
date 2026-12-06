import { expect, test, type Page } from '@playwright/test'

// Roda só no projeto `demo-somente-leitura` (playwright.config.ts): o mesmo build, servido com
// DEMO_SOMENTE_LEITURA=1 numa porta e num banco próprios. Escolher o perfil continua valendo (é só um cookie);
// favoritar, criar, editar, excluir e confirmar a importação mostram a mensagem e não gravam nada.

const MENSAGEM = 'Esta é uma demonstração somente leitura: rode o projeto localmente para cadastrar, importar e favoritar.'

async function entrarComo(page: Page, nome: string) {
  await page.goto('/entrar')
  await page.getByRole('button', { name: new RegExp(`Entrar como ${nome}`) }).click()
  await expect(page.getByTestId('perfil-atual')).toContainText(nome)
}

test('uma faixa no topo avisa que a demonstração só lê', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('faixa-demo')).toContainText('Demonstração somente leitura')
  await page.goto('/comparar')
  await expect(page.getByTestId('faixa-demo')).toBeVisible()
})

test('a faixa e o aviso não criam rolagem horizontal em 360 px nem a 140% (257 px), nos dois temas', async ({ page }) => {
  for (const esquema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: esquema })
    for (const largura of [360, 257]) {
      await page.setViewportSize({ width: largura, height: 740 })
      await page.goto('/comparar?aviso=somente-leitura')
      await expect(page.getByTestId('aviso-somente-leitura')).toBeVisible()
      const { rolagem, visivel } = await page.evaluate(() => ({
        rolagem: document.documentElement.scrollWidth,
        visivel: document.documentElement.clientWidth,
      }))
      expect(rolagem, `${esquema}, ${largura} px`).toBeLessThanOrEqual(visivel)
    }
  }
})

test('comprador: favoritar mostra a mensagem, mantém a busca e não grava o favorito', async ({ page }) => {
  await entrarComo(page, 'Marina Teixeira')
  await page.goto('/comparar?q=kavora')
  const linha = page.getByTestId('oferta').first()
  await linha.getByRole('button', { name: /^Favoritar/ }).click()

  await expect(page).toHaveURL(/q=kavora/)
  await expect(page).toHaveURL(/aviso=somente-leitura/)
  await expect(page.getByTestId('aviso-somente-leitura')).toHaveText(MENSAGEM)
  await expect(page.getByTestId('oferta').first().getByRole('button', { name: /^Favoritar(?!da)/ })).toBeVisible()

  await page.goto('/favoritos')
  await expect(page.getByTestId('favoritos-vazio')).toBeVisible()
})

test('fornecedor: criar oferta mostra a mensagem e a oferta não aparece no painel', async ({ page }) => {
  await entrarComo(page, 'Bruno Almeida')
  await page.goto('/fornecedor/nova')
  await page.getByLabel('Nome do produto').fill('Oferta que a demonstração não grava')
  await page.getByLabel('Categoria').fill('Papelaria')
  await page.getByLabel('Unidade', { exact: true }).fill('cx')
  await page.getByLabel('Preço (R$)').fill('12,90')
  await page.getByLabel('Estoque').fill('40')
  await page.getByRole('button', { name: 'Criar oferta' }).click()
  await expect(page.getByRole('alert').filter({ hasText: MENSAGEM })).toBeVisible()

  await page.goto('/fornecedor')
  await expect(page.getByText('Oferta que a demonstração não grava')).toHaveCount(0)
})

test('fornecedor: excluir oferta mostra a mensagem e a oferta continua no painel', async ({ page }) => {
  await entrarComo(page, 'Bruno Almeida')
  await page.goto('/fornecedor')
  const antes = await page.getByRole('row').count()
  await page.getByRole('link', { name: /^Editar / }).first().click()
  await page.getByText('Excluir esta oferta').click()
  await page.getByRole('button', { name: 'Excluir definitivamente' }).click()
  await expect(page.getByRole('alert').filter({ hasText: MENSAGEM })).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(antes)
})

test('fornecedor: a pré-visualização do CSV funciona, e confirmar a importação mostra a mensagem', async ({ page }) => {
  await entrarComo(page, 'Carla Menezes')
  await page.goto('/fornecedor/importar')
  await page.getByLabel('Arquivo CSV').setInputFiles('public/exemplo-ofertas.csv')
  await page.getByRole('button', { name: 'Pré-visualizar' }).click()
  await expect(page.getByRole('heading', { name: 'Pré-visualização' })).toBeVisible()

  await page.getByRole('button', { name: /Confirmar importação/ }).click()
  await expect(page.getByRole('alert').filter({ hasText: MENSAGEM })).toBeVisible()

  await page.goto('/fornecedor')
  await expect(page.getByText('Lâmpada LED Lumina 9W branca')).toHaveCount(0)
})
