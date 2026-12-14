# Comparador de Preços de Fornecedores

Cada fornecedor escreve o nome do produto do seu jeito. Este comparador junta as ofertas da mesma mercadoria,
mesmo escritas de formas diferentes, e mostra do menor para o maior preço. É um MVP de portfólio: Next.js,
SQLite e nenhum serviço externo.

**Demonstração:** <https://comparador-precos-fornecedores.vercel.app>, **somente leitura**: dá para entrar em um perfil,
navegar, buscar, filtrar e comparar, mas favoritar, cadastrar, editar, excluir e importar são recusados com um aviso.
Para testar tudo, [rode o projeto localmente](#como-rodar). Todos os dados são fictícios.

> Todos os nomes de empresa, produto, pessoa e telefone são fictícios. Não há login real, pagamento nem dado
> pessoal, e a demonstração publicada não grava nada de quem a visita.

![Demonstração: o comprador entra, busca "kavora", vê as grafias agrupadas com o menor preço, favorita e chama o fornecedor no WhatsApp](docs/img/demo.gif)

## O problema

O comprador de uma empresa recebe a mesma mercadoria de vários fornecedores, e cada um escreve o nome de um
jeito: `KAVORA X-10 128GB PRETO`, `Celular Kavora X10 128 GB - preto`, `Smartphone Kávora X10 128GB Preto`.
Comparar preço vira conferir item por item numa planilha. Já o fornecedor quer publicar o catálogo inteiro, não
digitar produto por produto.

O comparador resolve os dois lados: o fornecedor sobe o catálogo (formulário ou CSV), e o comprador vê um cartão
por produto, com todas as grafias, o menor preço, o estoque e um botão para falar com quem vende.

## Funcionalidades

- **Comparação agrupada.** Um cartão por produto, com as ofertas do menor para o maior preço, o selo "Menor preço"
  e a economia em relação ao maior preço com estoque. Ofertas sem estoque ficam no fim, marcadas.
- **Busca e filtros** por texto (cada palavra casa com o começo de uma palavra do nome, com sinônimos), categoria, faixa de preço, UF do fornecedor e
  "só com estoque", mais três ordens. Tudo vai para o endereço da página, então o link pode ser compartilhado, e
  funciona até sem JavaScript.
- **Favoritos** do comprador, com o preço e o estoque de agora.
- **WhatsApp:** botão em cada oferta que abre `wa.me` com a mensagem pronta para o fornecedor.
- **Painel do fornecedor:** criar, editar e excluir as próprias ofertas. Um fornecedor não mexe na oferta de outro,
  nem forjando o `id`.
- **Importação de CSV** com pré-visualização linha a linha (`nova`, `atualiza` ou `erro: motivo`) e confirmação numa
  transação só. Aceita `;` ou `,`, preço `12,90` ou `12.90`, arquivo do Excel em português.
- **Perfis de demonstração** (comprador e fornecedor) no lugar de login.

## Telas

O visual segue a ideia "papel e tinta, com marca-texto": fundo de papel, texto em azul-marinho, o verde só para a
economia ("Menor preço") e o âmbar como marca-texto. As grafias dos fornecedores aparecem em fonte monoespaçada
(dado bruto) e o produto agrupado em sans (dado organizado). Há tema claro e tema escuro, escolhido pelo sistema.

| | |
|---|---|
| ![Página inicial](docs/img/01-home.png) | ![Escolha do perfil de demonstração](docs/img/02-entrar.png) |
| Página inicial | Escolha do perfil |
| ![Comparação: o grupo do Kávora X10 128GB com as grafias dos fornecedores](docs/img/03-comparar.png) | ![Busca e filtros combinados](docs/img/04-busca-filtros.png) |
| Comparação: um produto, quatro grafias | Busca e filtros |
| ![Favoritos do comprador](docs/img/05-favoritos.png) | ![Painel do fornecedor](docs/img/06-painel-fornecedor.png) |
| Favoritos | Painel do fornecedor |

Importação de CSV, com a coluna `marca` e uma linha de preço inválido que a pré-visualização recusa (borda vermelha
à esquerda, ícone e o motivo na própria linha):

![Importação de CSV com a pré-visualização](docs/img/07-importar-csv.png)

No celular (360 px):

| | |
|---|---|
| ![Comparação em tela de 360 px](docs/img/08-comparar-360.png) | ![Painel do fornecedor em tela de 360 px](docs/img/09-painel-360.png) |

## Como rodar

Requisito: Node 24 (arquivo `.nvmrc`; `nvm use` escolhe a versão). O banco é SQLite pelo módulo embutido
`node:sqlite`: nada nativo para compilar nem serviço para subir.

```bash
npm ci
npm run db:reset   # apaga, migra e semeia data/app.db com os dados fictícios
npm run dev        # http://localhost:3000
```

O banco também se cria sozinho: se o arquivo de `DATABASE_PATH` (padrão `data/app.db`, veja `.env.example`) não
existe ou está vazio, a primeira requisição aplica as migrations (`db/migrations/`) e o seed (`db/seed/`).

> **Banco criado antes da migration `0002` (marca da oferta):** rode `npm run db:reset`. As migrations novas são
> aplicadas sozinhas, mas o seed só roda em banco vazio; sem o reset, as ofertas antigas ficam sem marca.
> Se o `npm run dev` estava rodando, reinicie-o: ele mantém aberto o arquivo antigo.

### Roteiro de 2 minutos

1. Abra `http://localhost:3000`, clique em **Sou comprador** e entre como **Marina Teixeira**.
2. Busque `kavora`. O cartão "Celular Kavora X10 128 GB - preto" traz as quatro grafias dos fornecedores, com o menor
   preço em destaque. Os outros dois cartões são o X10 256GB e o X11, que **não** se misturam com ele.
3. Favorite a oferta mais barata e abra **Favoritos**. O botão do WhatsApp abre uma conversa com a mensagem pronta
   (os telefones são fictícios).
4. Troque de perfil (**Trocar perfil**) e entre como **Bruno Almeida** (Distribuidora Horizonte). Em **Importar CSV**,
   baixe o arquivo de exemplo, envie e confira a pré-visualização.

Os passos 3 e 4 gravam no banco (favoritar, importar), então na demonstração publicada eles mostram o aviso de
somente leitura; rodando localmente, funcionam por inteiro.

### Demonstração somente leitura

Com `DEMO_SOMENTE_LEITURA=1`, ou na Vercel (que define `VERCEL=1`), o app recusa toda escrita do domínio: favoritar e
remover favorito, criar, editar e excluir oferta, e confirmar a importação de CSV. A pessoa vê a mensagem "Esta é uma
demonstração somente leitura…" e uma faixa no topo da página; a pré-visualização do CSV e a escolha do perfil
continuam funcionando, porque não gravam no banco. Localmente o modo fica desligado, e tudo grava. A regra mora em
`src/lib/demo.ts` e a guarda fica nas funções que escrevem (`favoritos.ts` e `ofertas/escrita.ts`), não nas telas;
a migration e o seed de inicialização gravam por outro caminho e continuam valendo.

### Perfis de demonstração

Não há login: o perfil escolhido em `/entrar` fica num cookie `perfil` (`httpOnly`, `sameSite=lax`). Um valor
adulterado vira visitante, que só compara. O papel e o dono de cada oferta são conferidos no servidor, a partir do
banco, e não do que o navegador manda.

| Papel | Perfis |
|---|---|
| Comprador | Marina Teixeira, Rafael Duarte |
| Fornecedor | Bruno Almeida (Distribuidora Horizonte), Carla Menezes (Atacado Ponte Alta), Diego Fontes (Comercial Rio Sereno), Elisa Rocha (Central Norte Suprimentos), Fábio Lins (Casa Vale Verde Atacadista), Gabriela Moura (Mercantil Litoral Sul) |

### Os quatro portões

Rode um de cada vez; a saída do lint tem de vir vazia.

| Comando | O que faz |
|---|---|
| `npm run lint` | ESLint, com zero avisos |
| `npm run typecheck` | `tsc --noEmit`, TypeScript estrito |
| `npm test` | Vitest: regras puras e integração com banco em memória |
| `npm run e2e` | Playwright em 1280 px e 360 px; recria `data/e2e.db`, faz o build e sobe `next start` na porta 3100. Um segundo servidor, na 3101 e com `DEMO_SOMENTE_LEITURA=1`, atende o projeto da demonstração somente leitura |

Outros: `npm run build` e `npm start` (produção) e `npm run capturas`, que refaz as imagens deste README em
`docs/img/` sobre um banco recém-semeado.

## Arquitetura

```
src/app/            rotas (App Router): /, /entrar, /comparar, /favoritos, /fornecedor (+ nova, editar, importar)
src/components/     cartão do grupo, linha da oferta, ações (favoritar e WhatsApp); ui/: botão, campo, cartão, estados
src/lib/comparacao/ agrupamento por semelhança: módulo puro, sem banco e sem React
src/lib/ofertas/    leitura, escrita e validação das ofertas (SQL parametrizado)
src/lib/csv/        parser de CSV, puro
src/lib/            dinheiro, acesso (quem pode o quê), sessão, busca, favoritos, WhatsApp
src/lib/db/         abrir o banco, aplicar migrations, transação
db/migrations/      SQL versionado; db/seed/ os dados fictícios
e2e/, tests/        Playwright e Vitest
```

**Fluxo da comparação.** `/comparar` é uma página de servidor. Ela lê as ofertas do SQLite
(`lerOfertas`, com filtros parametrizados), agrupa em memória (`agrupar`, módulo puro), aplica a busca por texto e
a ordem, e renderiza os cartões. O agrupamento roda a cada requisição: para centenas de ofertas custa milissegundos,
e evita um índice derivado que poderia ficar velho. Escritas (favoritar, painel, importação) são Server Actions que
conferem o papel e o dono no servidor e as linhas afetadas.

**Banco.** Quatro tabelas: `fornecedores`, `usuarios`, `ofertas` e `favoritos`, com `CHECK` no esquema (preço e
estoque não negativos, telefone só com dígitos, papel e fornecedor coerentes). O seed traz 6 fornecedores, 8 perfis e
108 ofertas em 8 categorias: 33 produtos, cada um escrito de 3 a 5 jeitos, e 9 pares "quase iguais" que **não** podem
agrupar (128GB × 256GB, X10 × X11…).

## Competências

**Principais:** Next.js · TypeScript · Processamento de texto · Testes automatizados · SQLite

**Também usadas:** Importação de dados (CSV) · Design responsivo · Acessibilidade web · Playwright · Vitest

## Decisões técnicas

**Next.js (App Router) com TypeScript estrito.** Páginas de servidor leem o banco direto, e formulários comuns
funcionam sem JavaScript (a busca, os filtros e o favoritar são testados no e2e com o JavaScript desligado). O
driver do banco é síncrono, então as páginas que o usam chamam `connection()` para não consultar na hora do build.

**`node:sqlite` em vez de ORM ou driver nativo.** O módulo vem com o Node 24: `npm ci` não baixa binário (isso era
um risco, porque a rede das sessões de desenvolvimento recusa download de binários do GitHub) e o build da Vercel não
precisa de configuração extra. SQL escrito à mão, sempre com `?`: são quatro tabelas e poucas consultas, e um ORM
esconderia justamente o que o projeto quer mostrar. As migrations são arquivos `.sql` numerados, aplicados em
transação, com a checagem de chaves estrangeiras antes do `COMMIT`.

**Preço em centavos inteiros.** Nada de `float` para dinheiro. A leitura (`12,90`, `1.234,50`, `12.90`) e a
formatação em `pt-BR` moram num módulo só, `src/lib/dinheiro.ts`, usado pelo formulário, pelo CSV, pelo filtro de
faixa de preço e pelas telas.

**Perfis de demonstração em vez de login.** É um MVP de demonstração, sem dado pessoal, e o que importa mostrar é a
diferença entre comprador, fornecedor e visitante. A regra de quem pode o quê fica em `src/lib/acesso.ts`
(`podeEditarOferta`, `podeFavoritar`) e é conferida no servidor, a partir do banco.

**CSV com pré-visualização.** Nada é gravado antes da confirmação, e o servidor relê e revalida o arquivo nos dois
passos (nada "já validado" vem do navegador). A importação só acrescenta ou atualiza (casa por nome normalizado,
dentro do próprio fornecedor) e nunca exclui. As linhas com erro aparecem com o motivo e não são gravadas. Limites de
1 MB e 2.000 linhas. O parser é puro e testado sem banco.

**Visual: tokens, fontes e ícones.** Toda cor vem de um token em `src/app/globals.css`, com par no tema escuro, e
`tests/tokens.test.ts` recalcula o contraste (WCAG 2.x) de cada par declarado nos dois temas. Tamanhos em `rem`, então
a página aguenta texto a 140% sem rolar na horizontal (conferido no e2e a 257 px). As fontes (IBM Plex Sans, Inter e
IBM Plex Mono) vêm de `next/font`, baixadas no build e servidas do próprio site: nenhuma requisição a CDN em tempo
de execução. Os ícones são Lucide (licença ISC), genéricos: o botão de conversa leva um balão, não a marca de um
mensageiro. A navegação vira menu inferior no celular e os filtros viram uma gaveta aberta pelo endereço (`#filtros`, com
`:target` no CSS): os dois funcionam sem JavaScript. Os componentes de base ficam em `src/components/ui/` e as telas do comprador e do
fornecedor os reaproveitam.

**Desvios do guia visual, aceitos.** (1) O estado "carregando" não usa esqueleto: um `loading.tsx` esconderia a
página de quem não roda JavaScript, e uma guarda em `tests/sem-javascript-guarda.test.ts` impede que ele volte.
(2) O marca-texto âmbar nas partes divergentes de cada grafia fica para a versão completa, porque exige comparar o
texto de cada linha com as demais; no lugar dele, a ilustração da página inicial mostra o recurso. (3) Os filtros
ocupam uma coluna fixa de 14 rem no desktop, em vez de duas colunas da grade de seis. (4) O token `--cor-escurecer`
(fundo atrás da gaveta de filtros) existe, com par nos dois temas, e não faz parte do guia.

**Testes e CI.** Regras puras com Vitest, o banco em memória nas integrações e Playwright nos dois tamanhos de tela.
O GitHub Actions roda os quatro portões em cada PR, e nada entra na `main` sem eles.

### Como o agrupamento funciona

Não usa IA nem biblioteca externa: é um módulo puro de TypeScript, determinístico, em `src/lib/comparacao/`.

1. **Normalização.** Minúsculas, sem acento nem pontuação; a unidade cola no número (`128 GB` → `128gb`,
   `1 litro` → `1l`); `X-10` vira `x10`; `1,30` e `1,3` são o mesmo decimal; sinônimos se igualam (`celular` →
   `smartphone`, `sem fio` → `semfio`, `preta` → `preto`) e as palavras vazias saem.
2. **Especificação.** De cada nome o código extrai as **medidas** na unidade-base (`1 L` → `ml:1000`, `1TB` →
   `gb:1000`), a **quantidade da embalagem** (`cx 12`, `c/ 50`, `500 folhas`), os **qualificadores** (`pro`, `max`,
   `mini`, `AA`…) e os **atributos** de variante (cor, tamanho, sabor). Um bloco `30x20x15 cm` é **uma** medida, guardada em mm (`300x200x150 mm` é o mesmo bloco).
   Um número sem unidade (`X10`) é uma dimensão própria, que nunca cobre uma medida com unidade.
3. **Regra dura (risco nº 2 do projeto).** Antes de olhar a semelhança, duas ofertas só agrupam se forem
   compatíveis: em toda dimensão presente nos dois nomes, os valores precisam ser iguais (128GB × 256GB, X10 × X11,
   110V × 220V e 500 ml × 1 L nunca agrupam); quantidade e qualificadores precisam coincidir (`X10` × `X10 Pro` não
   agrupam); atributos da mesma família não podem divergir (azul × preto, P × G).
4. **Decisão #13: a omissão agrupa.** Se um nome **omite** uma medida que o outro tem, as ofertas agrupam
   (`Pendrive 32GB` × `Pendrive 32GB USB 3.0`). Catálogos reais omitem especificação o tempo todo, e separar essas
   ofertas esconderia a comparação. A regra vale só para omissão: se cada lado tem uma medida que o outro não tem,
   não agrupam.
5. **Decisão #14: a marca entra na regra dura.** A marca é um campo da oferta (formulário e coluna `marca` do CSV).
   Marcas diferentes nunca agrupam. Se o fornecedor não informou, o código procura no nome uma das marcas que
   existem **no banco** (não há lista fixa); duas marcas do mesmo tamanho no nome são ambíguas, e nenhuma é escolhida.
   Marca ausente segue a decisão #13: não barra, e a ausência não vira ponte entre duas marcas diferentes.
6. **Semelhança**, só entre ofertas da mesma categoria: nota = 0,5 × Dice dos termos + 0,5 × Dice dos trigramas.
   Os trigramas toleram erro de digitação (`Kavra` agrupa com `Kávora`). O limiar é 0,5 (`LIMIAR_PADRAO`), e um
   teste sobre o seed confere que ele separa os 33 produtos do gabarito sem misturar nenhum.
7. **Fusão por union-find determinístico.** Os pares candidatos são unidos da maior nota para a menor, com empate
   decidido pelo `id`. Cada grupo guarda o conjunto dos grupos incompatíveis com ele, e dois grupos só se fundem se
   nenhum par entre eles for incompatível: um `Kavora X10` sem capacidade não vira ponte entre o de 128GB e o de
   256GB. A entrada é ordenada por `id`, então a ordem de chegada não muda o resultado.

As tabelas de sinônimos e de atributos são `Map`, e uma regra de lint barra `Record` e `Object.fromEntries` com
texto externo: um objeto literal devolveria o que está no protótipo para um nome como "Kit Constructor".

### Limites conhecidos

O agrupamento escolhe não esconder a comparação; por isso há casos em que ele erra, para os dois lados. Cada item
abaixo foi conferido no código desta versão.

- **Agrupa quando não devia:** `Caderno Folhavera 96 folhas` × `Papel Folhavera 96 folhas`. Mesma marca e mesmos
  números, e o que difere é só o substantivo. Não acontece no seed.
- **CSV no formato antigo, sem a coluna `marca`:** pela decisão #14, marca ausente segue a #13, então marcas
  diferentes podem voltar a agrupar. Exemplo: o `Detergente Verdelar neutro 500 mL`, importado sem a coluna e
  sem nenhuma oferta do catálogo com a marca Verdelar, agrupa com o `Detergente Brilhax neutro 500 ml`. Basta uma
  oferta com a marca informada para o dicionário passar a achá-la em todas; o CSV de exemplo já traz a coluna.
- **Marca que é palavra comum:** uma marca cadastrada como "Original", por exemplo, seria achada no nome de
  ofertas sem marca. A ambiguidade entre duas marcas do mesmo tamanho é tratada; a palavra sozinha, não.
- **Separa quando devia agrupar:**
  - a **ordem do bloco** conta: `20x30x40` ≠ `40x30x20`;
  - nomes com **4 ou mais blocos** `AxBxC`: as duas ofertas têm de ter o mesmo número de blocos e a mesma lista de
    blocos escritos (mesmos números e mesma unidade, em qualquer ordem da lista); na dúvida o código separa. Até 3
    blocos, o código casa um bloco com o outro mesmo com a unidade escrita de jeitos diferentes
    (`LIMITE_BLOCOS_FLEXIVEIS` = 3), porque o emparelhamento ficaria caro para um nome digitado à vontade;
  - `Smartphone Kavora X10 128GB` × `Smartphone Kavora X10 128GB 4GB RAM` não agrupam, porque a capacidade e a RAM
    caem na mesma dimensão (`gb`) e o nome com duas medidas não coincide com o de uma.
- **Custo:** a compatibilidade é calculada por par de nomes distintos, O(n²) por categoria. É folgado para um
  catálogo de demonstração (há teste de desempenho com 500 nomes distintos numa categoria só), mas não é o desenho
  para milhões de ofertas.

## Testes

| Suíte | O que cobre |
|---|---|
| Vitest, `tests/` | Dinheiro e leitura de preço; guardas de acesso; migrations, restrições do esquema e seed num banco em memória; normalização e agrupamento (com o gabarito do seed como oráculo independente e um caso adversarial de desempenho); a regra da marca e o schema antigo; parser de CSV; validação e escrita de ofertas (o fornecedor A não altera a oferta do B); busca, filtros e ordenação; favoritos; o modo somente leitura (cada escrita barrada com o modo ligado e liberada com ele desligado); mensagem e link do WhatsApp; este README (links e imagens existem, nada proibido no texto); o canário da guarda de lint |
| Playwright, `e2e/` | Cada jornada em 1280 px e em 360 px: perfis e cookie adulterado; painel do fornecedor, importação de CSV e erros de formulário; comparação e agrupamento do seed; busca, filtros, favoritos e WhatsApp (inclusive com JavaScript desligado e a 257 px, que é 360 px com a letra a 140%); ausência de rolagem horizontal. Um projeto à parte, `demo-somente-leitura`, roda contra um servidor com `DEMO_SOMENTE_LEITURA=1` e confere a faixa, a mensagem e que nada foi gravado |

Números medidos em 06-12-2026, no commit `05c253e` (o commit seguinte só muda este README), Node 24, cada portão rodado separado: **385 testes
unitários** em 25 arquivos e **120 testes e2e** (57 cenários nos dois tamanhos de tela, mais 6 da demonstração somente
leitura). `lint` com saída vazia e `typecheck` com código 0.

## O que ficaria para a versão completa

- **Login real e multiempresa:** contas, convite de usuários por empresa, papéis e auditoria no lugar dos perfis.
- **Postgres e busca indexada:** banco online com índice de texto (ou um serviço de busca) para catálogos grandes;
  hoje o agrupamento roda em memória, a cada requisição.
- **Histórico de preço:** guardar cada mudança de preço e mostrar a evolução e o alerta de queda.
- **Pedido e cotação:** do favorito para a cotação formal e o pedido, no lugar do contato por WhatsApp.
- **API para ERP:** o fornecedor sincroniza o catálogo por API, sem CSV manual.
- **Proteção contra fórmula em CSV exportado:** células que começam com `=`, `+`, `-` ou `@` são gravadas como estão.
  Como o MVP não exporta CSV, o risco é baixo; ao exportar, é preciso neutralizá-las.
- **Notificações:** aviso de preço menor ou de estoque que voltou.
- **Moderação:** revisão de ofertas e de fornecedores, denúncia de oferta enganosa.
- **Agrupamento melhor:** dicionário de marcas e de sinônimos mantido por quem cuida do catálogo, e a confirmação
  humana de agrupamentos duvidosos.

## Aviso

Este é um projeto de demonstração, e a versão publicada só lê. Empresas, pessoas, produtos, preços, marcas e telefones são inventados e não
correspondem a nenhuma pessoa ou empresa real. Os telefones usam um DDD (`00`) que nenhuma operadora usa, para que
o botão do WhatsApp nunca chegue a alguém.
