// Lista única das imagens do README. Quem gera (`scripts/capturas.ts`), quem confere (`tests/readme.test.ts`)
// e quem escreve o README partem daqui: uma imagem fora da lista é órfã, e uma da lista fora do README é esquecida.

export const PASTA_IMAGENS = 'docs/img'

export type Imagem = { arquivo: string; descricao: string }

export const IMAGENS: readonly Imagem[] = [
  { arquivo: 'demo.gif', descricao: 'Fluxo do comprador: entrar, buscar "kavora", ver as grafias agrupadas, favoritar e chamar no WhatsApp' },
  { arquivo: '01-home.png', descricao: 'Página inicial' },
  { arquivo: '02-entrar.png', descricao: 'Escolha do perfil de demonstração' },
  { arquivo: '03-comparar.png', descricao: 'Comparação: o grupo do Kávora X10 128GB com as grafias dos fornecedores' },
  { arquivo: '04-busca-filtros.png', descricao: 'Busca e filtros combinados' },
  { arquivo: '05-favoritos.png', descricao: 'Favoritos do comprador' },
  { arquivo: '06-painel-fornecedor.png', descricao: 'Painel do fornecedor' },
  { arquivo: '07-importar-csv.png', descricao: 'Importação de CSV com a pré-visualização' },
  { arquivo: '08-comparar-360.png', descricao: 'Comparação em tela de 360 px' },
  { arquivo: '09-painel-360.png', descricao: 'Painel do fornecedor em tela de 360 px' },
]
