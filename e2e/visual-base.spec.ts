import { expect, test } from '@playwright/test'

// Frente visual-base (#20): a base visual vale para os dois temas e para a escala de 140% (257 px).
for (const tema of ['light', 'dark'] as const) {
  test.describe(`tema ${tema}`, () => {
    test.use({ colorScheme: tema })

    for (const rota of ['/', '/entrar']) {
      test(`${rota} não rola na horizontal a 140% (257 px)`, async ({ page }) => {
        await page.setViewportSize({ width: 257, height: 740 })
        await page.goto(rota)
        const { rolagem, largura } = await page.evaluate(() => ({
          rolagem: document.documentElement.scrollWidth,
          largura: document.documentElement.clientWidth,
        }))
        expect(rolagem).toBeLessThanOrEqual(largura)
      })
    }

    // Com perfil, o menu inferior ganha o 3º item e o topo mostra o nome e a empresa: o caso mais largo.
    for (const [perfil, rota] of [
      ['Marina Teixeira', '/favoritos'],
      ['Carla Menezes', '/fornecedor'],
    ] as const) {
      test(`${rota} com o perfil ${perfil} não rola na horizontal a 140% (257 px)`, async ({ page }) => {
        await page.goto('/entrar')
        await page.getByRole('button', { name: new RegExp(`Entrar como ${perfil}`) }).click()
        await expect(page.getByTestId('perfil-atual')).toContainText(perfil)
        await page.setViewportSize({ width: 257, height: 740 })
        await page.goto(rota)
        const { rolagem, largura } = await page.evaluate(() => ({
          rolagem: document.documentElement.scrollWidth,
          largura: document.documentElement.clientWidth,
        }))
        expect(rolagem).toBeLessThanOrEqual(largura)
      })
    }

    test('a home usa os tokens do guia: papel/tinta e fonte de título carregada do próprio site', async ({ page }) => {
      await page.goto('/')
      const fundo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
      expect(fundo).toBe(tema === 'light' ? 'rgb(246, 244, 238)' : 'rgb(20, 33, 61)')
      const hosts = new Set<string>()
      page.on('request', (r) => hosts.add(new URL(r.url()).host))
      await page.reload()
      await page.evaluate(() => document.fonts.ready)
      expect([...hosts]).toEqual(['localhost:3100'])
    })
  })
}

test('a busca do topo leva a /comparar com a consulta, e a aba da rota atual fica marcada', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Principal' })
  await expect(nav.getByRole('link', { name: 'Comparar' })).not.toHaveAttribute('aria-current', 'page')
  await page.getByRole('searchbox', { name: 'Pesquisar ofertas' }).fill('kavora')
  await page.getByRole('button', { name: 'Pesquisar', exact: true }).click()
  await expect(page).toHaveURL(/\/comparar\?q=kavora$/)
  await expect(nav.getByRole('link', { name: 'Comparar' })).toHaveAttribute('aria-current', 'page')
  // Em /comparar a página tem o próprio formulário: o topo não repete a busca.
  await expect(page.getByRole('searchbox', { name: 'Pesquisar ofertas' })).toHaveCount(0)
})

test('no celular (360 px) cada link do menu inferior tem alvo de toque de 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/entrar')
  await page.getByRole('button', { name: /Entrar como Marina Teixeira/ }).click()
  await expect(page).toHaveURL(/\/comparar$/)
  const links = page.getByRole('navigation', { name: 'Principal' }).getByRole('link')
  expect(await links.count()).toBeGreaterThanOrEqual(3)
  for (const link of await links.all()) {
    const caixa = (await link.boundingBox())!
    expect(caixa.height, `altura do alvo "${await link.innerText()}", em px de CSS`).toBeGreaterThanOrEqual(44)
    expect(caixa.width, `largura do alvo "${await link.innerText()}"`).toBeGreaterThanOrEqual(44)
  }
})
