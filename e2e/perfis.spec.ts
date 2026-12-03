import { expect, test, type Page } from '@playwright/test'

async function semRolagemHorizontal(page: Page) {
  const { rolagem, largura } = await page.evaluate(() => ({
    rolagem: document.documentElement.scrollWidth,
    largura: document.documentElement.clientWidth,
  }))
  expect(rolagem, 'a página não pode rolar na horizontal').toBeLessThanOrEqual(largura)
}

test('home → entrar como comprador → cabeçalho mostra o nome', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Compare o preço')
  await expect(page.getByTestId('perfil-atual')).toContainText('Escolher perfil')
  await semRolagemHorizontal(page)

  await page.getByRole('link', { name: 'Sou comprador' }).click()
  await expect(page).toHaveURL(/\/entrar\?papel=comprador$/)
  await expect(page.getByRole('heading', { name: 'Compradores' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fornecedores' })).toBeVisible()
  await semRolagemHorizontal(page)

  await page.getByRole('button', { name: /Entrar como Marina Teixeira/ }).click()
  await expect(page).toHaveURL(/\/comparar$/)
  const perfil = page.getByTestId('perfil-atual')
  await expect(perfil).toContainText('Comprador:')
  await expect(perfil).toContainText('Marina Teixeira')
  await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Favoritos' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Painel do fornecedor' })).toHaveCount(0)
  await semRolagemHorizontal(page)
})

test('trocar de perfil para fornecedor muda o cabeçalho e a navegação', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Entrar como Rafael Duarte/ }).click()
  await expect(page.getByTestId('perfil-atual')).toContainText('Rafael Duarte')

  await page.getByRole('link', { name: 'Trocar perfil' }).click()
  await expect(page).toHaveURL(/\/entrar$/)
  await page.getByRole('button', { name: /Entrar como Bruno Almeida/ }).click()

  await expect(page).toHaveURL(/\/fornecedor$/)
  const perfil = page.getByTestId('perfil-atual')
  await expect(perfil).toContainText('Fornecedor:')
  await expect(perfil).toContainText('Bruno Almeida')
  await expect(perfil).toContainText('Distribuidora Horizonte')
  await expect(perfil).not.toContainText('Rafael Duarte')
  await expect(page.getByRole('link', { name: 'Painel do fornecedor' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Favoritos' })).toHaveCount(0)
  await semRolagemHorizontal(page)
})

test('o cookie do perfil é httpOnly e sameSite=Lax; sair volta ao visitante', async ({ page, context }) => {
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Entrar como Marina Teixeira/ }).click()
  await expect(page.getByTestId('perfil-atual')).toContainText('Marina Teixeira')

  const perfil = (await context.cookies()).find((c) => c.name === 'perfil')
  expect(perfil).toMatchObject({ value: '1', httpOnly: true, sameSite: 'Lax' })

  await page.goto('/entrar')
  await page.getByRole('button', { name: 'Sair do perfil' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByTestId('perfil-atual')).toContainText('Escolher perfil')
})

test('cookie adulterado não quebra a página: vira visitante', async ({ page, context }) => {
  await context.addCookies([{ name: 'perfil', value: '9999', url: 'http://localhost:3100' }])
  await page.goto('/comparar')
  await expect(page.getByTestId('perfil-atual')).toContainText('Escolher perfil')

  await context.addCookies([{ name: 'perfil', value: "1 OR 1=1", url: 'http://localhost:3100' }])
  await page.goto('/comparar')
  await expect(page.getByTestId('perfil-atual')).toContainText('Escolher perfil')
})

test('rotas das próximas frentes respondem com a página provisória', async ({ page }) => {
  for (const [rota, titulo] of [
    ['/comparar', 'Comparar preços'],
    ['/favoritos', 'Favoritos'],
    ['/fornecedor', 'Painel do fornecedor'],
  ] as const) {
    const resposta = await page.goto(rota)
    expect(resposta?.status(), rota).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(titulo)
    await semRolagemHorizontal(page)
  }
})
