// Gera as imagens do README em docs/img/: os prints em 1280 px e 360 px e o GIF da demonstração.
// Uso: npm run capturas            (recria data/capturas.db, faz o build, sobe o servidor e fotografa)
//      npm run capturas -- --sem-build   (reaproveita o .next do build anterior, só para ajustar o roteiro)
// Tudo sai do banco recém-semeado, com perfis de demonstração e dados fictícios: rodar duas vezes dá as
// mesmas telas, salvo a coluna "Atualizado em" do painel, que mostra a hora em que o seed rodou. O GIF é montado em JavaScript puro (scripts/gif.ts).
import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { type Browser, type BrowserContext, chromium, type Page } from '@playwright/test'
import { OFERTAS } from '../db/seed/dados.ts'
import { formatarCentavos } from '../src/lib/dinheiro.ts'
import { IMAGENS, PASTA_IMAGENS } from './capturas-lista.ts'
import { montarGif, type Quadro } from './gif.ts'

const PORTA = 3200
const URL_BASE = `http://localhost:${PORTA}`
const BANCO = 'data/capturas.db'
const ENV = { ...process.env, DATABASE_PATH: BANCO }

// Na bancada (sessão na web) o Chromium pré-instalado pode ser de outra revisão que a do @playwright/test:
// a mesma regra do playwright.config.ts, só fora do CI.
const NAVEGADOR_LOCAL = '/opt/pw-browsers/chromium'
const executablePath =
  !process.env.CI && !existsSync(chromium.executablePath()) && existsSync(NAVEGADOR_LOCAL) ? NAVEGADOR_LOCAL : undefined

// A oferta mais barata do Nébula X10 128GB no seed: a que o GIF e os prints favoritam.
const doProduto = (produto: string) => OFERTAS.filter((o) => o.produto === produto)
const maisBarata = doProduto('nebula-x10-128gb-preto').reduce((a, b) => (b.precoCentavos < a.precoCentavos ? b : a))

const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function rodar(comando: string, argumentos: string[]) {
  const resultado = spawnSync(comando, argumentos, { stdio: 'inherit', env: ENV })
  if (resultado.error) throw resultado.error
  if (resultado.status !== 0) throw new Error(`${comando} ${argumentos.join(' ')} terminou com código ${resultado.status}`)
}

async function subirServidor(): Promise<ChildProcess> {
  // Um servidor de outra rodada na mesma porta responderia no lugar do novo, com o banco velho: melhor parar.
  const jaResponde = await fetch(URL_BASE).then(() => true, () => false)
  if (jaResponde) throw new Error(`Já há um servidor respondendo em ${URL_BASE}. Encerre-o (pkill -f next-server) e rode de novo.`)
  // `detached`: o `next start` cria um processo filho, e matar só o pai deixaria o servidor velho na porta.
  const servidor = spawn('npx', ['next', 'start', '-p', String(PORTA)], { env: ENV, stdio: 'ignore', detached: true })
  for (let tentativa = 0; tentativa < 120; tentativa++) {
    try {
      if ((await fetch(URL_BASE)).ok) return servidor
    } catch {
      // ainda subindo
    }
    await esperar(500)
  }
  derrubar(servidor)
  throw new Error(`O servidor não respondeu em ${URL_BASE} em 60 s.`)
}

function derrubar(servidor: ChildProcess) {
  if (servidor.pid === undefined) return
  try {
    process.kill(-servidor.pid, 'SIGTERM')
  } catch (erro) {
    // O servidor já tinha morrido: o erro que importa é o de quem chamou, não este.
    if ((erro as NodeJS.ErrnoException).code !== 'ESRCH') throw erro
  }
}

async function entrarComo(page: Page, nome: string) {
  await page.goto('/entrar')
  await page.getByRole('button', { name: new RegExp(`Entrar como ${nome}`) }).click()
  await page.getByTestId('perfil-atual').filter({ hasText: nome }).waitFor()
}

async function foto(page: Page, arquivo: string, opcoes: { paginaInteira?: boolean } = {}) {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: join(PASTA_IMAGENS, arquivo), fullPage: opcoes.paginaInteira ?? false })
  console.log(`  ${arquivo}`)
}

// O cartão de um produto, achado pelo nome de uma das ofertas dele.
const cartaoCom = (page: Page, nome: string) =>
  page.getByTestId('grupo').filter({ has: page.getByTestId('nome-oferta').getByText(nome, { exact: true }) })

async function gif(contexto: BrowserContext): Promise<void> {
  const page = await contexto.newPage()
  const quadros: Quadro[] = []
  const quadro = async (atrasoMs: number) => {
    quadros.push({ png: await page.screenshot({ type: 'png' }), atrasoMs })
  }

  // 1. Visitante na página inicial.
  await page.goto('/')
  await quadro(1800)

  // 2. Escolhe "Sou comprador" e o perfil.
  await page.getByRole('link', { name: 'Sou comprador' }).click()
  await page.getByRole('heading', { name: 'Escolha um perfil de demonstração' }).waitFor()
  await quadro(1400)
  await page.getByRole('button', { name: /Entrar como Marina Teixeira/ }).click()
  await page.getByRole('searchbox', { name: 'Buscar produto' }).waitFor()
  await quadro(1400)

  // 3. Digita "nebula" no campo de busca.
  const campo = page.getByRole('searchbox', { name: 'Buscar produto' })
  await campo.click()
  for (const parcial of ['n', 'neb', 'nebula']) {
    await campo.fill(parcial)
    await quadro(parcial === 'nebula' ? 900 : 350)
  }
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
  await page.getByTestId('contagem').filter({ hasText: 'produtos encontrados' }).waitFor()

  // 4. Mostra o grupo do Nébula X10 com as grafias dos fornecedores e o menor preço.
  const grupo = cartaoCom(page, maisBarata.nome)
  await grupo.scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollBy(0, -24))
  await quadro(3400)

  // 5. Favorita a oferta mais barata.
  const linha = grupo.getByTestId('oferta').first()
  await linha.getByRole('button', { name: /^Favoritar/ }).click()
  await linha.getByRole('button', { name: /^Favoritada/ }).waitFor()
  await quadro(2000)

  // 6. Aponta o botão do WhatsApp, que abre a conversa com a mensagem pronta.
  const whatsapp = linha.getByRole('link', { name: /Falar no WhatsApp/ })
  await whatsapp.hover()
  await quadro(2600)

  const bytes = montarGif(quadros)
  writeFileSync(join(PASTA_IMAGENS, 'demo.gif'), bytes)
  const segundos = quadros.reduce((soma, q) => soma + q.atrasoMs, 0) / 1000
  console.log(`  demo.gif (${quadros.length} quadros, ${segundos.toFixed(1)} s, ${(bytes.length / 1e6).toFixed(2)} MB)`)
  await page.close()
}

async function printsDoComprador(contexto: BrowserContext): Promise<void> {
  const page = await contexto.newPage()
  await entrarComo(page, 'Marina Teixeira')

  // O grupo do Nébula X10 128GB, com as grafias de cada fornecedor.
  // Altura maior que a padrão: o cartão do produto aparece inteiro, com as quatro grafias.
  await page.setViewportSize({ width: 1280, height: 1250 })
  await page.goto('/comparar?q=nebula+x10+128gb')
  await cartaoCom(page, maisBarata.nome).waitFor()
  await foto(page, '03-comparar.png')

  // Busca com filtros combinados: só com estoque, faixa de preço e ordem por menor preço.
  await page.goto('/comparar?q=nebula&min=1.500&max=2.500&estoque=1&ordem=preco')
  await page.getByRole('link', { name: 'Limpar filtros' }).waitFor()
  await foto(page, '04-busca-filtros.png')
  await page.setViewportSize({ width: 1280, height: 800 })

  // Favoritos: duas ofertas favoritadas pela própria tela (o GIF, que favorita a do Nébula, roda por último).
  for (const termo of ['papel a4', 'detergente']) {
    await page.goto(`/comparar?q=${encodeURIComponent(termo)}&estoque=1&ordem=preco`)
    const primeira = page.getByTestId('oferta').first()
    await primeira.getByRole('button', { name: /^Favoritar/ }).click()
    await primeira.getByRole('button', { name: /^Favoritada/ }).waitFor()
  }
  await page.goto('/favoritos')
  await page.getByTestId('favorito').first().waitFor()
  await foto(page, '05-favoritos.png')
  await page.close()
}

/** O arquivo de exemplo, com o preço da terceira linha estragado, para a prévia mostrar o que a importação recusa. */
function csvComUmaLinhaErrada(): Buffer {
  const linhas = readFileSync('public/exemplo-ofertas.csv', 'utf8').trimEnd().split(/\r?\n/)
  const colunas = linhas[0]!.split(';')
  const preco = colunas.indexOf('preco')
  if (preco < 0 || linhas.length < 4) throw new Error('public/exemplo-ofertas.csv mudou de formato: ajuste scripts/capturas.ts.')
  const campos = linhas[3]!.split(';')
  campos[preco] = 'dez reais'
  linhas[3] = campos.join(';')
  return Buffer.from(linhas.join('\n') + '\n', 'utf8')
}

async function printsDoFornecedor(contexto: BrowserContext, arquivos: { painel: string; importar: string | null }): Promise<void> {
  const page = await contexto.newPage()
  await entrarComo(page, 'Bruno Almeida')
  await page.goto('/fornecedor')
  await page.getByRole('heading', { level: 1, name: 'Painel do fornecedor' }).waitFor()
  await foto(page, arquivos.painel)

  if (arquivos.importar !== null) {
    await page.goto('/fornecedor/importar')
    await page.getByLabel('Arquivo CSV').setInputFiles({ name: 'exemplo-ofertas.csv', mimeType: 'text/csv', buffer: csvComUmaLinhaErrada() })
    await page.getByRole('button', { name: 'Pré-visualizar' }).click()
    await page.getByRole('heading', { name: 'Pré-visualização' }).waitFor()
    await foto(page, arquivos.importar, { paginaInteira: true })
  }
  await page.close()
}

async function main() {
  const semBuild = process.argv.includes('--sem-build')
  mkdirSync(PASTA_IMAGENS, { recursive: true })

  console.log('Banco novo e build...')
  rmSync(BANCO, { force: true })
  rodar('node', ['scripts/db-reset.ts'])
  if (!semBuild) rodar('npx', ['next', 'build'])

  const servidor = await subirServidor()
  let navegador: Browser | undefined
  try {
    navegador = await chromium.launch({ executablePath, args: ['--lang=pt-BR'] })
    const comum = { baseURL: URL_BASE, locale: 'pt-BR', colorScheme: 'light' as const }

    console.log('Prints em 1280 px...')
    const desktop = { ...comum, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }
    const visitante = await navegador.newContext(desktop)
    const paginaDoVisitante = await visitante.newPage()
    await paginaDoVisitante.goto('/')
    await foto(paginaDoVisitante, '01-home.png')
    await paginaDoVisitante.goto('/entrar')
    await foto(paginaDoVisitante, '02-entrar.png', { paginaInteira: true })
    await visitante.close()

    const comprador = await navegador.newContext(desktop)
    await printsDoComprador(comprador)
    await comprador.close()

    const fornecedor = await navegador.newContext(desktop)
    await printsDoFornecedor(fornecedor, { painel: '06-painel-fornecedor.png', importar: '07-importar-csv.png' })
    await fornecedor.close()

    console.log('Prints em 360 px...')
    const celular = { ...comum, viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    const compradorCelular = await navegador.newContext(celular)
    const paginaDoCelular = await compradorCelular.newPage()
    await entrarComo(paginaDoCelular, 'Rafael Duarte')
    await paginaDoCelular.goto('/comparar?q=nebula+x10+128gb')
    await cartaoCom(paginaDoCelular, maisBarata.nome).waitFor()
    await foto(paginaDoCelular, '08-comparar-360.png')
    await compradorCelular.close()

    const fornecedorCelular = await navegador.newContext(celular)
    await printsDoFornecedor(fornecedorCelular, { painel: '09-painel-360.png', importar: null })
    await fornecedorCelular.close()

    // Por último: o GIF favorita a oferta mais barata, e os prints acima a mostram ainda sem favorito.
    console.log('GIF (1120 x 640)...')
    const contextoGif = await navegador.newContext({ ...comum, viewport: { width: 1120, height: 640 } })
    await gif(contextoGif)
    await contextoGif.close()
  } finally {
    await navegador?.close()
    derrubar(servidor)
  }

  const faltando = IMAGENS.filter((imagem) => !existsSync(join(PASTA_IMAGENS, imagem.arquivo)))
  if (faltando.length > 0) throw new Error(`Imagens da lista que o script não gerou: ${faltando.map((i) => i.arquivo).join(', ')}`)
  console.log(`Pronto: ${IMAGENS.length} arquivos em ${PASTA_IMAGENS}/ (oferta usada no GIF: ${maisBarata.nome}, ${formatarCentavos(maisBarata.precoCentavos)}).`)
}

await main()
