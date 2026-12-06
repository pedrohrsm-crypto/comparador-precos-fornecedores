// Dados de demonstração. TUDO é fictício: empresas, pessoas, marcas, modelos e telefones.
// Os WhatsApp usam o DDD 00, que nenhuma operadora usa: o link wa.me nunca cai numa pessoa real (55 00 90000-0xxx).
//
// Cada produto aparece escrito de 3 a 5 jeitos por fornecedores diferentes. A chave `produto` é o
// gabarito do agrupamento (não vai para o banco): a frente de comparação usa para testar que junta o
// que é igual e separa os "quase iguais" (issue #2).

export const CATEGORIAS = [
  'Eletrônicos',
  'Informática',
  'Papelaria',
  'Limpeza',
  'Alimentos',
  'Ferramentas',
  'Embalagens',
  'Escritório',
] as const

export type Categoria = (typeof CATEGORIAS)[number]

export type FornecedorSeed = { id: number; nome: string; cidade: string; uf: string; whatsapp: string }

export const FORNECEDORES: readonly FornecedorSeed[] = [
  { id: 1, nome: 'Distribuidora Horizonte', cidade: 'São Paulo', uf: 'SP', whatsapp: '5500900000001' },
  { id: 2, nome: 'Atacado Ponte Alta', cidade: 'Belo Horizonte', uf: 'MG', whatsapp: '5500900000002' },
  { id: 3, nome: 'Comercial Rio Sereno', cidade: 'Curitiba', uf: 'PR', whatsapp: '5500900000003' },
  { id: 4, nome: 'Central Norte Suprimentos', cidade: 'Recife', uf: 'PE', whatsapp: '5500900000004' },
  { id: 5, nome: 'Casa Vale Verde Atacadista', cidade: 'Goiânia', uf: 'GO', whatsapp: '5500900000005' },
  { id: 6, nome: 'Mercantil Litoral Sul', cidade: 'Porto Alegre', uf: 'RS', whatsapp: '5500900000006' },
]

export type UsuarioSeed =
  | { id: number; nome: string; papel: 'comprador'; fornecedorId: null }
  | { id: number; nome: string; papel: 'fornecedor'; fornecedorId: number }

export const USUARIOS: readonly UsuarioSeed[] = [
  { id: 1, nome: 'Marina Teixeira', papel: 'comprador', fornecedorId: null },
  { id: 2, nome: 'Rafael Duarte', papel: 'comprador', fornecedorId: null },
  { id: 3, nome: 'Bruno Almeida', papel: 'fornecedor', fornecedorId: 1 },
  { id: 4, nome: 'Carla Menezes', papel: 'fornecedor', fornecedorId: 2 },
  { id: 5, nome: 'Diego Fontes', papel: 'fornecedor', fornecedorId: 3 },
  { id: 6, nome: 'Elisa Rocha', papel: 'fornecedor', fornecedorId: 4 },
  { id: 7, nome: 'Fábio Lins', papel: 'fornecedor', fornecedorId: 5 },
  { id: 8, nome: 'Gabriela Moura', papel: 'fornecedor', fornecedorId: 6 },
]

/** [fornecedorId, nome como o fornecedor escreve, preço em centavos, estoque] */
type Variante = readonly [number, string, number, number]

/** `marca`: a mesma de todas as variantes (fictícia, a que aparece no nome). */
type ProdutoSeed = { produto: string; marca: string; categoria: Categoria; unidade: string; variantes: readonly Variante[] }

const PRODUTOS: readonly ProdutoSeed[] = [
  // Eletrônicos
  {
    produto: 'kavora-x10-128gb-preto',
    marca: 'Kávora',
    categoria: 'Eletrônicos',
    unidade: 'un',
    variantes: [
      [1, 'Smartphone Kávora X10 128GB Preto', 189990, 40],
      [2, 'Celular Kavora X10 128 GB - preto', 184900, 12],
      [3, 'KAVORA X-10 128GB PRETO', 179990, 5],
      [5, 'Smartphone Kavora X10 (128GB) Preto', 192500, 22],
    ],
  },
  {
    produto: 'kavora-x10-256gb-preto',
    marca: 'Kávora',
    categoria: 'Eletrônicos',
    unidade: 'un',
    variantes: [
      [1, 'Smartphone Kávora X10 256GB Preto', 219990, 18],
      [4, 'Celular Kavora X10 256 GB preto', 214900, 7],
      [6, 'KAVORA X10 256GB PRETO', 223000, 9],
    ],
  },
  {
    produto: 'kavora-x11-128gb-preto',
    marca: 'Kávora',
    categoria: 'Eletrônicos',
    unidade: 'un',
    variantes: [
      [2, 'Celular Kavora X11 128 GB - preto', 249900, 10],
      [3, 'KAVORA X-11 128GB PRETO', 244990, 4],
      [5, 'Smartphone Kávora X11 128GB Preto', 252000, 15],
    ],
  },
  {
    produto: 'fone-auritmo-b20-branco',
    marca: 'Auritmo',
    categoria: 'Eletrônicos',
    unidade: 'un',
    variantes: [
      [1, 'Fone Bluetooth Auritmo B20 Branco', 15990, 60],
      [3, 'FONE AURITMO B-20 BT BRANCO', 14990, 33],
      [4, 'Fone de ouvido sem fio Auritmo B20 - branco', 16490, 20],
      [6, 'Auritmo B20 fone bluetooth branco', 15500, 45],
    ],
  },
  {
    produto: 'carregador-voltix-20w-usbc',
    marca: 'Voltix',
    categoria: 'Eletrônicos',
    unidade: 'un',
    variantes: [
      [2, 'Carregador Voltix USB-C 20W', 5990, 100],
      [4, 'CARREGADOR VOLTIX 20 W USB C', 5490, 80],
      [5, 'Carregador rápido Voltix 20W tipo C', 6290, 50],
    ],
  },
  // Informática
  {
    produto: 'notebook-kordel-n14-8gb-256gb',
    marca: 'Kordel',
    categoria: 'Informática',
    unidade: 'un',
    variantes: [
      [1, 'Notebook Kordel N14 8GB 256GB SSD', 289900, 8],
      [2, 'Notebook Kordel N-14 8 GB RAM 256 GB SSD', 279900, 6],
      [6, 'NOTEBOOK KORDEL N14 8GB/256GB', 295000, 3],
    ],
  },
  {
    produto: 'notebook-kordel-n14-16gb-512gb',
    marca: 'Kordel',
    categoria: 'Informática',
    unidade: 'un',
    variantes: [
      [1, 'Notebook Kordel N14 16GB 512GB SSD', 369900, 5],
      [3, 'NOTEBOOK KORDEL N14 16GB/512GB SSD', 359900, 2],
      [4, 'Notebook Kordel N-14 16 GB RAM 512 GB SSD', 374900, 4],
    ],
  },
  {
    produto: 'mouse-kordel-m3-preto',
    marca: 'Kordel',
    categoria: 'Informática',
    unidade: 'un',
    variantes: [
      [1, 'Mouse sem fio Kordel M3 preto', 6990, 70],
      [2, 'Mouse Kordel M3 Wireless Preto', 6490, 55],
      [4, 'MOUSE KORDEL M-3 S/ FIO PRETO', 6290, 40],
      [5, 'Mouse óptico sem fio Kordel M3 - preto', 7190, 25],
    ],
  },
  {
    produto: 'pendrive-arquimem-32gb',
    marca: 'Arquimem',
    categoria: 'Informática',
    unidade: 'un',
    variantes: [
      [2, 'Pen drive Arquimem 32GB USB 3.0', 3990, 150],
      [3, 'PENDRIVE ARQUIMEM 32 GB USB3.0', 3690, 90],
      [6, 'Pendrive Arquimem 32GB', 4190, 60],
    ],
  },
  {
    produto: 'pendrive-arquimem-64gb',
    marca: 'Arquimem',
    categoria: 'Informática',
    unidade: 'un',
    variantes: [
      [2, 'Pen drive Arquimem 64GB USB 3.0', 5990, 80],
      [5, 'PENDRIVE ARQUIMEM 64 GB USB3.0', 5790, 35],
      [1, 'Pendrive Arquimem 64GB', 6190, 28],
    ],
  },
  // Papelaria
  {
    produto: 'papel-a4-folhavera-75g-500',
    marca: 'Folhavera',
    categoria: 'Papelaria',
    unidade: 'pacote',
    variantes: [
      [1, 'Papel sulfite A4 Folhavera 75g 500 folhas', 2990, 300],
      [2, 'Papel A4 Folhavera 75 g/m² pct 500 fls', 2890, 250],
      [4, 'PAPEL SULFITE A4 FOLHAVERA 75G C/500', 2790, 400],
      [5, 'Resma papel A4 Folhavera 75g (500 folhas)', 3150, 120],
      [6, 'Papel A4 75g Folhavera - 500 fls', 2950, 200],
    ],
  },
  {
    produto: 'caneta-traco-fino-azul-cx50',
    marca: 'Traço Fino',
    categoria: 'Papelaria',
    unidade: 'caixa',
    variantes: [
      [3, 'Caneta esferográfica Traço Fino azul cx 50', 4590, 60],
      [4, 'CANETA TRACO FINO AZUL CAIXA C/50', 4290, 45],
      [6, 'Caneta Traço Fino azul - caixa com 50', 4790, 30],
    ],
  },
  {
    produto: 'caderno-folhavera-10-materias',
    marca: 'Folhavera',
    categoria: 'Papelaria',
    unidade: 'un',
    variantes: [
      [1, 'Caderno universitário Folhavera 10 matérias 200 folhas', 2490, 100],
      [5, 'CADERNO UNIV FOLHAVERA 10 MAT 200FLS', 2290, 75],
      [3, 'Caderno Folhavera universitário 10 matérias (200 fls)', 2590, 40],
    ],
  },
  {
    produto: 'caderno-folhavera-1-materia',
    marca: 'Folhavera',
    categoria: 'Papelaria',
    unidade: 'un',
    variantes: [
      [2, 'Caderno universitário Folhavera 1 matéria 96 folhas', 990, 200],
      [4, 'CADERNO UNIV FOLHAVERA 1 MAT 96FLS', 949, 150],
      [6, 'Caderno Folhavera universitário 1 matéria (96 fls)', 1050, 80],
    ],
  },
  // Limpeza
  {
    produto: 'detergente-brilhax-neutro-500ml',
    marca: 'Brilhax',
    categoria: 'Limpeza',
    unidade: 'un',
    variantes: [
      [1, 'Detergente líquido Brilhax neutro 500 ml', 299, 500],
      [2, 'DETERGENTE BRILHAX NEUTRO 500ML', 279, 600],
      [4, 'Detergente Brilhax Neutro 500mL', 289, 350],
      [6, 'Detergente neutro Brilhax - 500 ml', 309, 420],
    ],
  },
  {
    produto: 'detergente-brilhax-neutro-1l',
    marca: 'Brilhax',
    categoria: 'Limpeza',
    unidade: 'un',
    variantes: [
      [3, 'Detergente líquido Brilhax neutro 1 L', 549, 200],
      [5, 'DETERGENTE BRILHAX NEUTRO 1L', 529, 150],
      [1, 'Detergente Brilhax Neutro 1 litro', 569, 110],
    ],
  },
  {
    produto: 'agua-sanitaria-orvalha-2l',
    marca: 'Orvalha',
    categoria: 'Limpeza',
    unidade: 'un',
    variantes: [
      [2, 'Água sanitária Orvalha 2 L', 799, 180],
      [3, 'AGUA SANITARIA ORVALHA 2L', 749, 140],
      [4, 'Água Sanitária Orvalha 2 litros', 829, 90],
    ],
  },
  {
    produto: 'saco-lixo-brilhax-100l-pct100',
    marca: 'Brilhax',
    categoria: 'Limpeza',
    unidade: 'pacote',
    variantes: [
      [1, 'Saco de lixo Brilhax 100 L preto c/ 100', 5990, 70],
      [5, 'SACO LIXO BRILHAX 100L PRETO PCT 100UN', 5690, 50],
      [6, 'Saco para lixo 100 litros Brilhax preto - 100 unidades', 6190, 40],
    ],
  },
  // Alimentos
  {
    produto: 'arroz-grao-serrano-t1-5kg',
    marca: 'Grão Serrano',
    categoria: 'Alimentos',
    unidade: 'pacote',
    variantes: [
      [2, 'Arroz branco tipo 1 Grão Serrano 5 kg', 2690, 300],
      [3, 'ARROZ GRAO SERRANO T1 5KG', 2590, 260],
      [4, 'Arroz Grão Serrano Tipo 1 - 5kg', 2790, 180],
      [6, 'Arroz tipo 1 Grão Serrano pacote 5 kg', 2650, 220],
    ],
  },
  {
    produto: 'arroz-grao-serrano-t1-1kg',
    marca: 'Grão Serrano',
    categoria: 'Alimentos',
    unidade: 'pacote',
    variantes: [
      [2, 'Arroz branco tipo 1 Grão Serrano 1 kg', 629, 500],
      [5, 'ARROZ GRAO SERRANO T1 1KG', 599, 400],
      [1, 'Arroz Grão Serrano Tipo 1 - 1kg', 649, 260],
    ],
  },
  {
    produto: 'cafe-trevilha-500g',
    marca: 'Trevilha',
    categoria: 'Alimentos',
    unidade: 'pacote',
    variantes: [
      [1, 'Café torrado e moído Trevilha 500 g', 1890, 150],
      [3, 'CAFE TREVILHA TORRADO MOIDO 500G', 1790, 120],
      [5, 'Café Trevilha tradicional 500g', 1950, 90],
      [6, 'Café moído Trevilha - pacote 500 g', 1850, 100],
    ],
  },
  {
    produto: 'oleo-soja-campina-alta-900ml',
    marca: 'Campina Alta',
    categoria: 'Alimentos',
    unidade: 'un',
    variantes: [
      [2, 'Óleo de soja Campina Alta 900 ml', 799, 240],
      [4, 'OLEO SOJA CAMPINA ALTA 900ML', 769, 200],
      [5, 'Óleo de Soja Campina Alta 900mL', 819, 160],
    ],
  },
  // Ferramentas
  {
    produto: 'furadeira-ferrozzo-fi650-110v',
    marca: 'Ferrozzo',
    categoria: 'Ferramentas',
    unidade: 'un',
    variantes: [
      [1, 'Furadeira de impacto Ferrozzo FI-650 650W 110V', 24990, 15],
      [3, 'FURADEIRA IMPACTO FERROZZO FI650 650W 110V', 23990, 8],
      [6, 'Furadeira Ferrozzo FI-650 650 W - 110 V', 25490, 10],
    ],
  },
  {
    produto: 'furadeira-ferrozzo-fi650-220v',
    marca: 'Ferrozzo',
    categoria: 'Ferramentas',
    unidade: 'un',
    variantes: [
      [1, 'Furadeira de impacto Ferrozzo FI-650 650W 220V', 24990, 12],
      [2, 'FURADEIRA IMPACTO FERROZZO FI650 650W 220V', 24490, 9],
      [4, 'Furadeira Ferrozzo FI-650 650 W - 220 V', 25990, 6],
    ],
  },
  {
    produto: 'jogo-chaves-ferrozzo-12pecas',
    marca: 'Ferrozzo',
    categoria: 'Ferramentas',
    unidade: 'un',
    variantes: [
      [2, 'Jogo de chaves de fenda e Phillips Ferrozzo 12 peças', 8990, 40],
      [4, 'JOGO CHAVES FERROZZO 12 PCS', 8490, 30],
      [5, 'Kit chaves Ferrozzo fenda/Phillips c/ 12 peças', 9290, 20],
    ],
  },
  {
    produto: 'trena-ferrozzo-5m',
    marca: 'Ferrozzo',
    categoria: 'Ferramentas',
    unidade: 'un',
    variantes: [
      [3, 'Trena Ferrozzo 5 m emborrachada', 2990, 60],
      [5, 'TRENA FERROZZO 5M', 2790, 45],
      [6, 'Trena emborrachada Ferrozzo 5 metros', 3190, 35],
    ],
  },
  // Embalagens
  {
    produto: 'caixa-papelao-caixalta-30x20x15-pct25',
    marca: 'Caixalta',
    categoria: 'Embalagens',
    unidade: 'pacote',
    variantes: [
      [1, 'Caixa de papelão Caixalta 30x20x15 cm pct 25', 7490, 40],
      [2, 'CAIXA PAPELAO CAIXALTA 30X20X15 C/25', 6990, 60],
      [6, 'Caixa papelão Caixalta 30 x 20 x 15 cm - 25 un', 7790, 25],
    ],
  },
  {
    produto: 'caixa-papelao-caixalta-40x30x20-pct25',
    marca: 'Caixalta',
    categoria: 'Embalagens',
    unidade: 'pacote',
    variantes: [
      [2, 'CAIXA PAPELAO CAIXALTA 40X30X20 C/25', 9990, 30],
      [5, 'Caixa de papelão Caixalta 40x30x20 cm pct 25', 10490, 20],
      [3, 'Caixa papelão Caixalta 40 x 30 x 20 cm - 25 un', 10290, 18],
    ],
  },
  {
    produto: 'fita-adesiva-caixalta-48mm-100m',
    marca: 'Caixalta',
    categoria: 'Embalagens',
    unidade: 'rolo',
    variantes: [
      [3, 'Fita adesiva transparente Caixalta 48 mm x 100 m', 690, 400],
      [4, 'FITA ADESIVA CAIXALTA 48MMX100M TRANSP', 649, 350],
      [5, 'Fita adesiva Caixalta transparente 48mm 100m', 719, 300],
      [6, 'Fita transparente Caixalta 48 mm 100 metros', 679, 250],
    ],
  },
  {
    produto: 'plastico-bolha-caixalta-1-30x100m',
    marca: 'Caixalta',
    categoria: 'Embalagens',
    unidade: 'rolo',
    variantes: [
      [1, 'Plástico bolha Caixalta 1,30 m x 100 m', 8990, 20],
      [4, 'PLASTICO BOLHA CAIXALTA 1,30X100M', 8590, 15],
      [5, 'Rolo plástico bolha Caixalta 1,3 m x 100 m', 9190, 12],
    ],
  },
  // Escritório
  {
    produto: 'grampeador-mesatec-26-6',
    marca: 'Mesatec',
    categoria: 'Escritório',
    unidade: 'un',
    variantes: [
      [1, 'Grampeador de mesa Mesatec 26/6 para 25 folhas', 3490, 50],
      [2, 'GRAMPEADOR MESATEC 26/6 25FLS', 3290, 40],
      [6, 'Grampeador Mesatec 26/6 - 25 folhas', 3590, 30],
    ],
  },
  {
    produto: 'cadeira-mesatec-c200-preta',
    marca: 'Mesatec',
    categoria: 'Escritório',
    unidade: 'un',
    variantes: [
      [3, 'Cadeira de escritório Mesatec C200 giratória preta', 59990, 6],
      [4, 'CADEIRA ESCRITORIO MESATEC C-200 GIRATORIA PRETA', 57990, 4],
      [5, 'Cadeira giratória Mesatec C200 - preta', 61990, 3],
    ],
  },
  {
    produto: 'calculadora-mesatec-12-digitos',
    marca: 'Mesatec',
    categoria: 'Escritório',
    unidade: 'un',
    variantes: [
      [2, 'Calculadora de mesa Mesatec 12 dígitos', 3990, 70],
      [5, 'CALCULADORA MESATEC 12 DIGITOS', 3790, 55],
      [6, 'Calculadora Mesatec de mesa 12 dígitos', 4190, 40],
    ],
  },
]

export type OfertaSeed = {
  /** Gabarito do agrupamento: ofertas com o mesmo `produto` são a mesma mercadoria. */
  produto: string
  fornecedorId: number
  nome: string
  marca: string
  categoria: Categoria
  unidade: string
  precoCentavos: number
  estoque: number
}

export const OFERTAS: readonly OfertaSeed[] = PRODUTOS.flatMap((p) =>
  p.variantes.map(([fornecedorId, nome, precoCentavos, estoque]) => ({
    produto: p.produto,
    fornecedorId,
    nome,
    marca: p.marca,
    categoria: p.categoria,
    unidade: p.unidade,
    precoCentavos,
    estoque,
  })),
)

/**
 * Pares "quase iguais" que NÃO podem agrupar (issue #2): o nome difere em um único detalhe de
 * especificação. A frente de comparação deve ter um teste negativo para cada um.
 */
export const PARES_QUASE_IGUAIS: readonly { a: string; b: string; diferenca: string }[] = [
  { a: 'kavora-x10-128gb-preto', b: 'kavora-x10-256gb-preto', diferenca: 'capacidade (128GB × 256GB)' },
  { a: 'kavora-x10-128gb-preto', b: 'kavora-x11-128gb-preto', diferenca: 'modelo (X10 × X11)' },
  { a: 'furadeira-ferrozzo-fi650-110v', b: 'furadeira-ferrozzo-fi650-220v', diferenca: 'voltagem (110V × 220V)' },
  { a: 'detergente-brilhax-neutro-500ml', b: 'detergente-brilhax-neutro-1l', diferenca: 'volume (500 ml × 1 L)' },
  { a: 'notebook-kordel-n14-8gb-256gb', b: 'notebook-kordel-n14-16gb-512gb', diferenca: 'memória (8GB × 16GB)' },
  { a: 'pendrive-arquimem-32gb', b: 'pendrive-arquimem-64gb', diferenca: 'capacidade (32GB × 64GB)' },
  { a: 'arroz-grao-serrano-t1-5kg', b: 'arroz-grao-serrano-t1-1kg', diferenca: 'peso (5 kg × 1 kg)' },
  { a: 'caderno-folhavera-10-materias', b: 'caderno-folhavera-1-materia', diferenca: 'matérias (10 × 1)' },
  {
    a: 'caixa-papelao-caixalta-30x20x15-pct25',
    b: 'caixa-papelao-caixalta-40x30x20-pct25',
    diferenca: 'medidas (30x20x15 × 40x30x20)',
  },
]
