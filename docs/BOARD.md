# Board — comparador-precos-fornecedores

> Único escritor: o PM. Atualizado em 2026-12-03. Sprint atual: **2026-S49** (milestone no GitHub).
> WIP de execução: 2 (D5). Colunas do `docs/GESTAO.md` §2.

| Frente | Issue | Coluna | Sessão | PR | Depende de |
|---|---|---|---|---|---|
| F1 · fundacao | #3 | Concluída (2026-12-03) | arquivada | #9 (merge 68cf2e9) | — |
| F2 · painel-fornecedor | #4 | Execução | `session_016M95sevPVM8gjDLqvAGydQ` | — | F1 ✓ |
| F3 · comparacao | #5 | Execução | `session_016M95sdaUtQigJQUTyVdAt7` | — | F1 ✓ |
| F4 · comprador (busca, filtros, favoritos, WhatsApp) | #6 | Pronta | — | — | F3 |
| F5 · readme-demo | #7 | Pronta | — | — | F2, F4 |

## Riscos abertos
- #1 `node:sqlite` no build do Next.js e na Vercel (exposição 6)
- #2 agrupamento juntar produtos diferentes (exposição 6)

## Baseline do build (PR #9, 2026-12-03)
6 rotas, todas dinâmicas (`ƒ`): o layout lê o cookie de perfil para o cabeçalho. Fonte: corpo do PR #9 e revisão do pm-revisor.
