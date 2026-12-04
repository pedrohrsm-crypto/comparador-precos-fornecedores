import { expect, test, type Page, type TestInfo } from '@playwright/test'

// Os dois projetos (1280 px e 360 px) rodam em paralelo no mesmo banco: cada um usa o seu fornecedor
// e nomes de oferta próprios, para um não mexer no que o outro está vendo.
const PERFIS: Record<string, { dono: string; outro: string }> = {
  'desktop-1280': { dono: 'Bruno Almeida', outro: 'Diego Fontes' },
  'celular-360': { dono: 'Carla Menezes', outro: 'Elisa Rocha' },
}

function perfis(info: TestInfo) {
  const perfil = PERFIS[info.project.name]
  if (!perfil) throw new Error(`Projeto sem perfil de teste: ${info.project.name}`)
  return perfil
}

async function entrarComo(page: Page, nome: string) {
  await page.goto('/entrar')
  await page.getByRole('button', { name: new RegExp(`Entrar como ${nome}`) }).click()
  await expect(page.getByTestId('perfil-atual')).toContainText(nome)
}

async function semRolagemHorizontal(page: Page) {
  const { rolagem, largura } = await page.evaluate(() => ({
    rolagem: document.documentElement.scrollWidth,
    largura: document.documentElement.clientWidth,
  }))
  expect(rolagem, 'a página não pode rolar na horizontal').toBeLessThanOrEqual(largura)
}

/** Soma "N novas" e "N atualizadas" de um resumo como "12 novas, 3 atualizadas, 2 com erro". */
function gravadas(resumo: string): number {
  const partes = /(\d+) novas?, (\d+) atualizadas?, (\d+) com erro/.exec(resumo)
  if (!partes) throw new Error(`Resumo fora do formato esperado: ${resumo}`)
  return Number(partes[1]) + Number(partes[2])
}

test('fornecedor: cria, edita o preço e importa o CSV de exemplo', async ({ page }, info) => {
  await entrarComo(page, perfis(info).dono)
  await expect(page).toHaveURL(/\/fornecedor$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Painel do fornecedor' })).toBeVisible()
  await semRolagemHorizontal(page)

  // Criar
  const nome = `Oferta de teste ${info.project.name} ${Date.now()}`
  await page.getByRole('link', { name: 'Nova oferta' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Nova oferta' })).toBeVisible()
  await semRolagemHorizontal(page)
  await page.getByLabel('Nome do produto').fill(nome)
  await page.getByLabel('Categoria').fill('Papelaria')
  await page.getByLabel('Unidade', { exact: true }).fill('cx')
  await page.getByLabel('Preço (R$)').fill('12,90')
  await page.getByLabel('Estoque').fill('40')
  await page.getByRole('button', { name: 'Criar oferta' }).click()

  await expect(page).toHaveURL(/\/fornecedor\?ok=criada$/)
  await expect(page.getByRole('status')).toHaveText('Oferta criada.')
  const linha = page.getByRole('row').filter({ hasText: nome })
  await expect(linha).toContainText('R$ 12,90 / cx')
  await expect(linha).toContainText('40')
  await semRolagemHorizontal(page)

  // Editar o preço
  await page.getByRole('link', { name: `Editar ${nome}` }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Editar oferta' })).toBeVisible()
  await expect(page.getByLabel('Preço (R$)')).toHaveValue('12,90')
  await semRolagemHorizontal(page)
  await page.getByLabel('Preço (R$)').fill('15,5')
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.getByRole('status')).toHaveText('Oferta atualizada.')
  await expect(page.getByRole('row').filter({ hasText: nome })).toContainText('R$ 15,50 / cx')

  // Importar o CSV de exemplo
  await page.getByRole('link', { name: 'Importar CSV' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Importar ofertas por CSV' })).toBeVisible()
  await semRolagemHorizontal(page)
  await page.getByLabel('Arquivo CSV').setInputFiles('public/exemplo-ofertas.csv')
  await page.getByRole('button', { name: 'Pré-visualizar' }).click()

  await expect(page.getByRole('heading', { name: 'Pré-visualização' })).toBeVisible()
  await expect(page.getByText(/\d+ novas?, \d+ atualizadas?, 0 com erro/).first()).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: 'Lâmpada LED Lumina 9W branca' })).toContainText(/nova|atualiza/)
  await semRolagemHorizontal(page)
  const resumoDaPrevia = (await page.locator('section[aria-labelledby="titulo-previa"] strong').first().innerText()).trim()
  expect(gravadas(resumoDaPrevia)).toBe(15)

  await page.getByRole('button', { name: /Confirmar importação de 15 linhas/ }).click()
  const concluida = page.getByRole('status')
  await expect(concluida).toContainText('Importação concluída:')
  expect(gravadas((await concluida.innerText()).trim())).toBe(15)

  await page.getByRole('link', { name: 'Ver minhas ofertas' }).click()
  await expect(page).toHaveURL(/\/fornecedor$/)
  const lampada = page.getByRole('row').filter({ hasText: 'Lâmpada LED Lumina 9W branca' })
  await expect(lampada).toContainText('R$ 8,90 / un')
  await expect(page.getByRole('row').filter({ hasText: 'Furadeira de bancada Ferralto 500 W' })).toContainText('R$ 1.234,50 / un')
  await semRolagemHorizontal(page)
})

test('formulário: mostra o erro junto do campo e não perde o que foi digitado', async ({ page }, info) => {
  await entrarComo(page, perfis(info).dono)
  await page.goto('/fornecedor/nova')

  await page.getByLabel('Nome do produto').fill('ab')
  await page.getByLabel('Categoria').fill('Papelaria')
  await page.getByLabel('Unidade', { exact: true }).fill('un')
  await page.getByLabel('Preço (R$)').fill('dez reais')
  await page.getByLabel('Estoque').fill('-3')
  await page.getByRole('button', { name: 'Criar oferta' }).click()

  await expect(page.getByText('O nome deve ter de 3 a 120 caracteres.')).toBeVisible()
  await expect(page.getByText(/Preço inválido/)).toBeVisible()
  await expect(page.getByText(/estoque deve ser um número inteiro/)).toBeVisible()
  await expect(page).toHaveURL(/\/fornecedor\/nova$/)
  // O texto digitado continua nos campos, e o campo com erro avisa os leitores de tela.
  await expect(page.getByLabel('Nome do produto')).toHaveValue('ab')
  await expect(page.getByLabel('Preço (R$)')).toHaveValue('dez reais')
  await expect(page.getByLabel('Nome do produto')).toHaveAttribute('aria-invalid', 'true')
  await semRolagemHorizontal(page)
})

test('pré-visualização marca cada linha como nova, atualiza ou erro, sem gravar nada', async ({ page }, info) => {
  await entrarComo(page, perfis(info).dono)
  // "Atualiza": um nome que o fornecedor já tem, escrito em outra caixa e sem acento.
  await page.goto('/fornecedor')
  const existente = (await page.locator('td[data-rotulo="Nome"]').first().innerText()).trim()
  const comoEscritoNoCsv = existente.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase()
  await page.goto('/fornecedor/importar')

  const csv = [
    'Nome,Categoria,Unidade,Preço,Estoque',
    `"Produto novo, só na prévia ${info.project.name}",Papelaria,un,"12,90",5`,
    `${comoEscritoNoCsv},Eletrônicos,un,1899.90,3`,
    'AB,Papelaria,un,1,1',
    'Produto sem estoque,Papelaria,un,5,muitos',
  ].join('\r\n')
  await page.getByLabel('Arquivo CSV').setInputFiles({ name: 'ofertas.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf8') })
  await page.getByRole('button', { name: 'Pré-visualizar' }).click()

  await expect(page.getByRole('heading', { name: 'Pré-visualização' })).toBeVisible()
  const linhas = page.getByRole('row')
  await expect(linhas.filter({ hasText: 'Produto novo, só na prévia' })).toContainText('nova')
  await expect(linhas.filter({ hasText: 'R$ 12,90 / un' })).toHaveCount(1)
  await expect(linhas.filter({ hasText: comoEscritoNoCsv })).toContainText('atualiza')
  await expect(linhas.filter({ hasText: 'erro: O nome deve ter de 3 a 120 caracteres.' })).toBeVisible()
  await expect(linhas.filter({ hasText: /erro: .*estoque/ })).toBeVisible()
  await expect(page.getByText('1 nova, 1 atualizada, 2 com erro').first()).toBeVisible()
  await semRolagemHorizontal(page)

  // Nada foi gravado: o painel não tem a linha da prévia.
  await page.goto('/fornecedor')
  await expect(page.getByText('Produto novo, só na prévia')).toHaveCount(0)
})

test('importação: arquivo inválido mostra o motivo; acima de 1 MB nem é enviado', async ({ page }, info) => {
  await entrarComo(page, perfis(info).dono)
  await page.goto('/fornecedor/importar')

  await page.getByLabel('Arquivo CSV').setInputFiles({ name: 'errado.csv', mimeType: 'text/csv', buffer: Buffer.from('produto;valor\nA;1\n') })
  await page.getByRole('button', { name: 'Pré-visualizar' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Cabeçalho inválido' })).toBeVisible()

  await page.getByLabel('Arquivo CSV').setInputFiles({ name: 'vazio.csv', mimeType: 'text/csv', buffer: Buffer.from('   \n') })
  await page.getByRole('button', { name: 'Pré-visualizar' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'O arquivo está vazio.' })).toBeVisible()

  await page.getByLabel('Arquivo CSV').setInputFiles({ name: 'grande.csv', mimeType: 'text/csv', buffer: Buffer.alloc(1_200_000, 'a') })
  await expect(page.getByText('O arquivo passa de 1 MB.')).toBeVisible()
  await page.getByRole('button', { name: 'Pré-visualizar' }).click()
  await expect(page.getByRole('heading', { name: 'Pré-visualização' })).toHaveCount(0)
  await semRolagemHorizontal(page)
})

test('importação: 2.000 linhas e quase 1 MB passam pela Server Action', async ({ page }, info) => {
  test.setTimeout(90_000)
  await entrarComo(page, perfis(info).dono)
  await page.goto('/fornecedor/importar')

  // Espaços no fim do campo são aparados pela validação, mas contam como bytes do arquivo.
  const cabecalho = 'nome;categoria;unidade;preco;estoque\n'
  const alvo = 990_000
  const folga = Math.floor((alvo - cabecalho.length) / 2000) - 45
  const linhas = Array.from({ length: 2000 }, (_, i) => `Item em lote ${info.project.name} ${i};Lote;un${' '.repeat(folga)};1,00;1`)
  const buffer = Buffer.from(cabecalho + linhas.join('\n'), 'utf8')
  expect(buffer.length).toBeGreaterThan(950_000)
  expect(buffer.length).toBeLessThan(1_000_000)

  await page.getByLabel('Arquivo CSV').setInputFiles({ name: 'lote.csv', mimeType: 'text/csv', buffer })
  await page.getByRole('button', { name: 'Pré-visualizar' }).click()
  await expect(page.getByRole('heading', { name: 'Pré-visualização' })).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText('2000 novas, 0 atualizadas, 0 com erro').first()).toBeVisible()
})

test('o arquivo de exemplo pode ser baixado', async ({ page }) => {
  const resposta = await page.request.get('/exemplo-ofertas.csv')
  expect(resposta.status()).toBe(200)
  expect(resposta.headers()['content-type']).toContain('csv')
  expect(await resposta.text()).toMatch(/^nome;marca;categoria;unidade;preco;estoque\r?\n/)
})

test('comprador e visitante veem a mensagem e o link para entrar; nada de formulário', async ({ page }) => {
  for (const rota of ['/fornecedor', '/fornecedor/nova', '/fornecedor/importar']) {
    await page.goto(rota)
    await expect(page.getByText('Esta área é só para perfis de fornecedor.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Entrar como fornecedor' })).toHaveAttribute('href', '/entrar?papel=fornecedor')
    await expect(page.getByRole('button', { name: /Criar oferta|Pré-visualizar/ })).toHaveCount(0)
  }

  await entrarComo(page, 'Marina Teixeira')
  await page.goto('/fornecedor')
  await expect(page.getByText('Esta área é só para perfis de fornecedor.')).toBeVisible()
  await semRolagemHorizontal(page)
})

test('um fornecedor não abre a edição da oferta de outro: 404, mesmo forjando o id', async ({ page }, info) => {
  const { dono, outro } = perfis(info)
  await entrarComo(page, dono)
  await page.goto('/fornecedor')
  const href = await page.getByRole('link', { name: /^Editar / }).first().getAttribute('href')
  expect(href).toMatch(/^\/fornecedor\/\d+\/editar$/)

  await entrarComo(page, outro)
  const resposta = await page.goto(href!)
  expect(resposta?.status()).toBe(404)
  await expect(page.getByRole('button', { name: 'Salvar alterações' })).toHaveCount(0)
})

// Guarda contra estouro horizontal com texto ampliado (140% de zoom equivale a uma janela de 360 / 1,4 ≈ 257 px).
// Já estourou duas vezes nesta frente: o `<code>` do cabeçalho do CSV (360 px) e os campos do formulário (257 px).
test('sem rolagem horizontal com 140% de ampliação (257 px)', async ({ page }, info) => {
  await page.setViewportSize({ width: 257, height: 740 })
  await entrarComo(page, perfis(info).dono)
  await semRolagemHorizontal(page)

  await page.goto('/fornecedor/nova')
  await page.getByLabel('Nome do produto').fill('ab')
  await page.getByRole('button', { name: 'Criar oferta' }).click()
  await expect(page.getByText('O nome deve ter de 3 a 120 caracteres.')).toBeVisible()
  await semRolagemHorizontal(page)

  await page.goto('/fornecedor/importar')
  await semRolagemHorizontal(page)
  await page.getByLabel('Arquivo CSV').setInputFiles('public/exemplo-ofertas.csv')
  await page.getByRole('button', { name: 'Pré-visualizar' }).click()
  await expect(page.getByRole('heading', { name: 'Pré-visualização' })).toBeVisible()
  await semRolagemHorizontal(page)
})

test('o aviso vem da URL, mas valor estranho em ?ok= não quebra o painel', async ({ page }, info) => {
  await entrarComo(page, perfis(info).dono)
  for (const valor of ['__proto__', 'constructor', 'toString', 'nao-existe']) {
    const resposta = await page.goto(`/fornecedor?ok=${valor}`)
    expect(resposta?.status(), valor).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: 'Painel do fornecedor' }), valor).toBeVisible()
    await expect(page.getByRole('status'), valor).toHaveCount(0)
  }
  await page.goto('/fornecedor?ok=criada')
  await expect(page.getByRole('status')).toHaveText('Oferta criada.')
})
