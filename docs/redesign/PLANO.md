# Redesign visual — plano do PM

> Ordem do Maestro de 2026-12-06 (decisão do Pedro): redesign completo do frontend seguindo a identidade visual do carrossel do LinkedIn do projeto. Entrada: guia visual do Estúdio, que o PM grava em `docs/redesign/GUIA-VISUAL.md` quando chegar. Nenhuma frente começa antes disso.

## Inventário (main @ f485867, 2026-12-06)
| Grupo | Telas e componentes | CSS atual |
|---|---|---|
| Base | `src/app/layout.tsx`, `src/app/globals.css` (30 tokens claro/escuro), `Cabecalho`, `FaixaDemo`, `EmConstrucao`, home `/`, `/entrar` | globals 179, Cabecalho 71, FaixaDemo 8, page 10, entrar 34 |
| Comprador | `/comparar` (`FormularioBusca`, filtros), `CartaoGrupo`, `LinhaOferta`, `AcoesOferta`, `/favoritos` | busca 106, comparacao 209, favoritos 42 |
| Fornecedor | `/fornecedor`, `/fornecedor/nova`, `/fornecedor/[id]/editar` (`FormularioOferta`), `/fornecedor/importar` (`ImportarCsv`), `AcessoNegado` | fornecedor 268 |
| Testes | e2e: comparar, comprador, demo, fornecedor, marca, perfis | — |

## Frentes (sequenciais; WIP 1 pela D5)
| # | Frente | Toca | Nível (D-PM9) | Depende de |
|---|---|---|---|---|
| R1 | `visual-base` | tokens do guia em `globals.css` (par claro/escuro), fontes por `next/font` local, componentes base (botão, campo, cartão, aviso, selo), layout, cabeçalho, faixa da demo, home e `/entrar` | padrão (sem migration, pagamento nem segurança) | guia visual |
| R2 | `visual-comprador` | `/comparar`, busca e filtros, cartões de grupo e ofertas, `/favoritos` | padrão | R1 |
| R3 | `visual-fornecedor` | `/fornecedor`, nova, editar, importar CSV, acesso negado; **última fatia:** regenerar prints e GIF (`npm run capturas`) e atualizar o README | padrão | R2 |

## Regras comuns a todas as frentes
- Os mesmos fluxos, regras e dados. Nenhum teste é removido, pulado ou enfraquecido; os e2e mudam só nos seletores e textos que mudarem.
- Contraste AA, foco visível, 360 px e 1280 px, temas claro e escuro. Toda cor vem de token com par nos dois temas; tamanhos em `rem`.
- Fontes por `next/font` ou arquivo local, sem CDN em tempo de execução. Nenhuma imagem ou marca de terceiros; nenhum nome de cliente, plataforma de freelance ou modelo de IA.
- Demo: sim (a Vercel republica a `main`; segue somente leitura).
- CI verde e veredito `aprovar` do `pm-revisor`; o PM integra por merge commit.
