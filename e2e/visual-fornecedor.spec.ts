import { expect, test, type Page, type TestInfo } from '@playwright/test'

// Frente visual-fornecedor (#22): painel, formulário, pré-visualização do CSV e acesso negado.
// Só lê (a pré-visualização não grava). Cada projeto usa o seu fornecedor, como em fornecedor.spec.ts.
const DONO: Record<string, string> = { 'desktop-1280': 'Bruno Almeida', 'celular-360': 'Carla Menezes' }

async function entrarComo(page: Page, nome: string) {
  await page.goto('/entrar')
  await page.getByRole('button', { name: new RegExp(`Entrar como ${nome}`) }).click()
  await expect(page.getByTestId('perfil-atual')).toContainText(nome)
}

const dono = (info: TestInfo) => DONO[info.project.name]!
const estilo = (alvo: ReturnType<Page['locator']>, propriedade: string) =>
  alvo.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), propriedade)

test('painel: nome, preço e estoque em mono; cabeçalho em Inter 500; linhas de pelo menos 44 px', async ({ page }, info) => {
  await entrarComo(page, dono(info))
  await page.goto('/fornecedor')
  const linha = page.getByRole('row').nth(1)
  expect(await estilo(linha.locator('td[data-rotulo="Nome"]'), 'font-family')).toMatch(/IBM Plex Mono/)
  expect(await estilo(linha.locator('td[data-rotulo="Preço"]'), 'font-family')).toMatch(/IBM Plex Mono/)
  expect(await estilo(linha.locator('td[data-rotulo="Categoria"]'), 'font-family')).not.toMatch(/Mono/)
  if ((info.project.use.viewport?.width ?? 1280) > 720) {
    expect(await estilo(page.getByRole('columnheader', { name: 'Categoria' }), 'font-weight')).toBe('500')
    const alturas = await page.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => tr.getBoundingClientRect().height))
    expect(Math.min(...alturas)).toBeGreaterThanOrEqual(44)
  }
})

test('pré-visualização: a linha com erro leva borda vermelha de 3 px, ícone e a mensagem na própria linha', async ({ page }, info) => {
  await entrarComo(page, dono(info))
  await page.goto('/fornecedor/importar')
  const csv = ['Nome,Categoria,Unidade,Preço,Estoque', 'Produto bom da prévia,Papelaria,un,"12,90",5', 'Produto com preço ruim,Papelaria,un,dez reais,5'].join('\r\n')
  await page.getByLabel('Arquivo CSV').setInputFiles({ name: 'o.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf8') })
  await page.getByRole('button', { name: 'Pré-visualizar' }).click()
  const erro = page.locator('tr[data-situacao="erro"]')
  await expect(erro).toHaveCount(1)
  await expect(erro).toContainText('erro: Preço inválido')
  await expect(erro.locator('svg')).toHaveCount(1)
  const celula = erro.locator('td').first()
  const mobile = (info.project.use.viewport?.width ?? 1280) <= 720
  const alvoDaBorda = mobile ? erro : celula
  const sombra = await estilo(alvoDaBorda, 'box-shadow')
  const borda = mobile
    ? { largura: await estilo(alvoDaBorda, 'border-left-width'), cor: await estilo(alvoDaBorda, 'border-left-color') }
    : { largura: /inset$|^rgb\([^)]*\) (-?\d+px) 0px 0px 0px inset/.exec(sombra)?.[1] ?? sombra, cor: sombra.match(/rgb\([^)]*\)/)?.[0] ?? '' }
  expect(borda.largura).toBe('3px')
  expect(borda.cor).toBe('rgb(180, 35, 24)') // --cor-erro no tema claro
  // A linha válida fica neutra: sem borda de erro.
  const valida = page.locator('tr[data-situacao="nova"]').first()
  expect(await estilo(valida.locator('td').first(), 'box-shadow')).toBe('none')
})

test('mensagem de sucesso tem ícone e anuncia como status', async ({ page }, info) => {
  await entrarComo(page, dono(info))
  await page.goto('/fornecedor?ok=criada')
  const mensagem = page.getByRole('status')
  await expect(mensagem).toHaveText('Oferta criada.')
  await expect(mensagem.locator('svg')).toHaveCount(1)
})

test('acesso negado: comprador vê a explicação e o botão para entrar como fornecedor', async ({ page }) => {
  await entrarComo(page, 'Marina Teixeira')
  for (const rota of ['/fornecedor', '/fornecedor/nova', '/fornecedor/importar']) {
    await page.goto(rota)
    await expect(page.getByRole('heading', { level: 1, name: 'Painel do fornecedor' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Entrar como fornecedor' })).toHaveAttribute('href', '/entrar?papel=fornecedor')
  }
})

test('formulário: erro do campo com ícone, ligado ao campo, e dica também ligada', async ({ page }, info) => {
  await entrarComo(page, dono(info))
  await page.goto('/fornecedor/nova')
  await page.getByRole('button', { name: 'Criar oferta' }).click()
  const nome = page.getByLabel('Nome do produto')
  await expect(nome).toHaveAttribute('aria-invalid', 'true')
  const marca = page.getByLabel('Marca (opcional)')
  await expect(marca).toHaveAttribute('aria-describedby', 'campo-marca-dica')
  const preco = page.getByLabel('Preço (R$)')
  await expect(preco).toHaveAttribute('aria-describedby', 'campo-preco-erro campo-preco-dica')
  expect(await estilo(nome, 'border-top-color')).toBe('rgb(180, 35, 24)')
})

test('topo com o perfil de fornecedor (texto longo) mantém o nome do produto inteiro dentro da tela', async ({ page }, info) => {
  await entrarComo(page, dono(info))
  await page.goto('/fornecedor')
  const marca = await page.getByRole('link', { name: 'Comparador de Preços' }).first().boundingBox()
  expect(marca).not.toBeNull()
  expect(marca!.x).toBeGreaterThanOrEqual(0)
  const largura = info.project.use.viewport?.width ?? 1280
  expect(marca!.x + marca!.width).toBeLessThanOrEqual(largura)
})
