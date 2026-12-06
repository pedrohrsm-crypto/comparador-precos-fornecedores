# Guia visual — comparador-precos-fornecedores

> Recebido do Estúdio dos MVPs em 2026-12-06 09:11 UTC, a pedido do Maestro. Origem: a direção criativa do carrossel de LinkedIn (05-12-2026), adaptada para a web, com par de tema escuro. Contrastes calculados pela fórmula WCAG 2.x. Transcrito sem reescrever; as notas do PM estão no fim.

## Conceito
"Papel e tinta, com marca-texto". Uma ferramenta de compras sóbria e confiável: fundo papel, texto em tinta azul-marinho, o verde reservado para a economia ("Menor preço") e o âmbar como marca-texto para mostrar divergência entre grafias. As grafias dos fornecedores aparecem em monoespaçada, como dado bruto; o produto agrupado aparece em sans limpa, como dado organizado. O contraste entre "bruto" (mono) e "agrupado" (sans) é a identidade.

## Paleta
**Tema claro (padrão)**
| Papel | Cor | Contraste |
|---|---|---|
| Fundo da página (papel) | `#F6F4EE` | — |
| Superfície (cartão, tabela) | `#FFFFFF` | — |
| Texto principal e marca (tinta) | `#14213D` | 14,52:1 no papel; 15,97:1 no branco |
| Texto de apoio | `#4B5563` | 6,87:1 |
| Economia / menor preço / sucesso | verde `#0B6E4F` | 5,69:1 |
| Selo "Menor preço" | fundo `#0B6E4F`, texto branco | 6,25:1 |
| Marca-texto de divergência | fundo âmbar `#F4B942` **atrás de texto tinta** | 9,02:1 (nunca âmbar como texto no claro: 1,61:1) |
| Erro | `#B42318` | 5,98:1 |
| Botão primário | fundo tinta `#14213D`, texto branco | 15,97:1 |
| Bordas | `#CBD5E1` (decorativa) | — |
| Contorno de input | `#8A94A6` | 3,06:1 contra o branco |

**Tema escuro (par)**
| Papel | Cor | Contraste |
|---|---|---|
| Fundo / superfície | tinta `#14213D` / `#1E2D4F` | — |
| Texto principal | papel `#F6F4EE` | 14,52:1 / 12,37:1 |
| Texto de apoio | `#CBD5E1` | 10,76:1 / 9,16:1 |
| Economia | verde-claro `#6EE7B7` | 10,48:1 / 8,93:1 |
| Selo "Menor preço" | fundo `#6EE7B7`, texto tinta | — |
| Âmbar | `#F4B942` pode ser texto (9,02:1 / 7,69:1); como marca-texto, segue com texto tinta | — |
| Erro | `#FCA5A5` | 8,42:1 / 7,17:1 |
| Botão primário | fundo papel `#F6F4EE`, texto tinta | 14,52:1 |
| Bordas | `#33436A` | — |

## Fontes
- Títulos: IBM Plex Sans 700 (600 no h3).
- Corpo e interface: Inter 400 e 500.
- Grafias de fornecedor, preços, SKUs e valores de economia: IBM Plex Mono 500.

## Escala tipográfica (base 16 px, em rem)
- Display (preço do produto no topo do cartão): 2,25rem / 1,1, IBM Plex Mono 500, algarismos tabulares.
- h1: 2,25rem / 1,15, IBM Plex Sans 700 · h2: 1,75rem / 1,2 · h3: 1,25rem / 1,3 (600).
- Corpo: 1rem / 1,5, Inter 400; forte, 500.
- Pequeno: 0,875rem / 1,45, Inter (é o mínimo).
- Dado mono (grafia, preço da linha): 0,9375rem / 1,4, IBM Plex Mono 500.

## Espaçamento e grade
- Base de 8 px; escala 4, 8, 16, 24, 32, 48, 64, 96.
- Margem da página: 16 px em 360, 24 no tablet, 90 no desktop; conteúdo até 1200 px.
- Grade de 6 colunas no desktop (calha 24): filtros em 2 colunas, resultados em 4. Em 360 px, os filtros viram uma gaveta (folha inferior).
- Topo fixo com rótulo de contexto (eco do "comparador · n/9" do carrossel).

## Raios e sombras
- Raio de 16 px em cartões e molduras; 8 px em inputs e botões; selo em pílula (999 px).
- Sombra suave e única: `0 1px 2px rgba(20,33,61,.06), 0 4px 16px rgba(20,33,61,.08)`. No escuro, sem sombra e com borda `#33436A`.

## Componentes
- **Cabeçalho:** papel com borda inferior `#CBD5E1`, nome do produto em IBM Plex Sans 700 tinta, campo de busca grande ao centro (é a ação principal) e atalho para favoritos à direita. No escuro: fundo tinta e borda `#33436A`.
- **Navegação:** poucas rotas; abas de texto com sublinhado tinta de 3 px na ativa. No celular, menu inferior com 3 ou 4 itens e alvo de 44 px.
- **Cartão de produto (componente-assinatura):** título do produto agrupado em Inter 500. Abaixo, as ofertas do menor para o maior preço. Cada linha traz o fornecedor, a grafia original em mono (com marca-texto âmbar nas partes que divergem, se mostrado) e o preço em mono à direita. A 1ª linha leva o selo verde "Menor preço" e a economia "− R$ X (Y%)" em verde. A ordem é a informação: nunca reordenar por outro critério sem rótulo.
- **Botões:** primário em tinta e branco; secundário com contorno tinta de 1,5 px. A ação de conversar com o fornecedor é um botão secundário com ícone de balão genérico, sem logo de mensageiro. Altura de 40 px (44 no celular), Inter 500. Foco: anel de 2 px `#F4B942` com afastamento de 2 px.
- **Filtros:** chips em pílula com contorno `#8A94A6`; o ativo fica em tinta cheio com texto papel. Os filtros vivem na URL, então "Limpar filtros" aparece sempre que houver algum.
- **Tabelas (painel do fornecedor, pré-visualização do CSV):** cabeçalho em Inter 500 0,875rem na cor de apoio, linhas de 44 px, valores em mono à direita. Na pré-visualização, a linha válida fica neutra; a linha com erro ganha borda esquerda `#B42318` de 3 px, ícone e a mensagem do erro na própria linha.
- **Formulários:** rótulo acima, input branco com borda `#8A94A6`, foco em tinta de 2 px, erro em `#B42318` com ícone e texto.
- **Favoritos:** estrela de contorno que vira preenchida em âmbar com contorno tinta (muda o ícone, não só a cor).
- **Estados:** vazio ("Nenhuma oferta com esses filtros" + Limpar filtros), carregando (esqueleto dos cartões) e erro (frase + Tentar de novo).

## Ilustração e ícones
- Ícones de linha de 1,5 a 2 px (Lucide ou Phosphor regular), 20 px, na cor do texto.
- Ilustração tipográfica e diagramática (grafias empilhadas com marca-texto, seta para um cartão). Sem fotos de produto de marca real.

## Evitar
- Âmbar ou verde-claro como texto no tema claro (falham contraste).
- Verde para qualquer coisa que não seja economia ou sucesso: o verde significa "menor preço".
- Logos de mensageiros, lojas ou marcas; nomes de marca reais nos dados.
- Mencionar IA: o agrupamento é determinístico.
- Números que não estejam no README.

## Notas do PM (2026-12-06)
1. **Fontes sem CDN em tempo de execução** (ordem do Maestro): use `next/font/google`, que baixa no build e serve do próprio site. Se o build nas sessões na web não alcançar o Google Fonts, use os pacotes `@fontsource/*` do npm com `next/font/local`. Diga no PR qual caminho funcionou.
2. **Nome "Nebula" no seed:** o guia avisa que pode coincidir com marca existente. A frente R1 troca "Nébula/Nebula" por um nome claramente fictício (conferir antes que não é marca conhecida) no seed, nos testes, nos e2e, no CSV de exemplo e no README, sem mudar nenhuma regra. Os testes trocam só o nome.
3. **Ícones:** Lucide (`lucide-react`, licença ISC) é aceito como dependência; os ícones são genéricos, sem logo de terceiros.
4. **Menu inferior no celular e gaveta de filtros:** entram na R1 (navegação) e na R2 (filtros). Precisam funcionar sem JavaScript onde hoje funciona (filtros por URL).
