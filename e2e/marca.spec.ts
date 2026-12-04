import { expect, test, type Page, type TestInfo } from '@playwright/test'

// Frente marca (#15). Os dois projetos (1280 px e 360 px) rodam em paralelo no mesmo banco que as outras
// specs: cada um usa um fornecedor que nenhuma outra spec usa (5 e 6) e nomes de oferta próprios.
const PERFIS = new Map([
  ['desktop-1280', 'Fábio Lins'],
  ['celular-360', 'Gabriela Moura'],
])

function fornecedorDoProjeto(info: TestInfo): string {
  const nome = PERFIS.get(info.project.name)
  if (!nome) throw new Error(`Projeto sem perfil de teste: ${info.project.name}`)
  return nome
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

const grupoCom = (page: Page, nome: string) =>
  page.getByTestId('grupo').filter({ has: page.getByTestId('nome-oferta').getByText(nome, { exact: true }) })

test('fornecedor cria oferta com marca; o erro da marca aparece junto do campo', async ({ page }, info) => {
  await entrarComo(page, fornecedorDoProjeto(info))
  await page.goto('/fornecedor/nova')
  const nome = `Oferta com marca ${info.project.name} ${Date.now()}`
  await page.getByLabel('Nome do produto').fill(nome)
  await page.getByLabel('Marca (opcional)').fill('m'.repeat(61))
  await page.getByLabel('Categoria').fill('Papelaria')
  await page.getByLabel('Unidade', { exact: true }).fill('un')
  await page.getByLabel('Preço (R$)').fill('3,50')
  await page.getByLabel('Estoque').fill('9')
  await page.getByRole('button', { name: 'Criar oferta' }).click()

  const marca = page.getByLabel('Marca (opcional)')
  await expect(page.getByText('A marca deve ter até 60 caracteres.')).toBeVisible()
  await expect(marca).toHaveAttribute('aria-invalid', 'true')
  await expect(marca).toHaveAccessibleDescription(/A marca deve ter até 60 caracteres\./)
  await semRolagemHorizontal(page)

  await marca.fill('  Pratex  ')
  await page.getByRole('button', { name: 'Criar oferta' }).click()
  await expect(page).toHaveURL(/\/fornecedor\?ok=criada$/)

  await page.getByRole('link', { name: `Editar ${nome}` }).click()
  await expect(page.getByLabel('Marca (opcional)')).toHaveValue('Pratex')
  await semRolagemHorizontal(page)
})

test('importar o CSV de exemplo e abrir /comparar: o detergente Verdelar não entra no grupo Brilhax', async ({
  page,
}, info) => {
  await entrarComo(page, fornecedorDoProjeto(info))
  await page.goto('/fornecedor/importar')
  await page.getByLabel('Arquivo CSV').setInputFiles('public/exemplo-ofertas.csv')
  await page.getByRole('button', { name: 'Pré-visualizar' }).click()

  const detergente = page.getByRole('row').filter({ hasText: 'Detergente Verdelar neutro 500 mL' })
  await expect(detergente.getByRole('cell').filter({ hasText: /^Verdelar$/ })).toHaveCount(1)
  await semRolagemHorizontal(page)
  await page.getByRole('button', { name: /Confirmar importação de 15 linhas/ }).click()
  await expect(page.getByRole('status')).toContainText('Importação concluída:')

  await page.goto('/comparar')
  const verdelar = grupoCom(page, 'Detergente Verdelar neutro 500 mL')
  await expect(verdelar).toHaveCount(1)
  await expect(verdelar).not.toContainText(/Brilhax/i)
  const brilhax = grupoCom(page, 'DETERGENTE BRILHAX NEUTRO 500ML')
  await expect(brilhax).toHaveCount(1)
  await expect(brilhax).not.toContainText('Verdelar')
  // O outro grupo misto de antes da frente: café Sabora no grupo Trevilha.
  await expect(grupoCom(page, 'Café torrado e moído Trevilha 500 g')).not.toContainText('Sabora')
  await semRolagemHorizontal(page)
})
