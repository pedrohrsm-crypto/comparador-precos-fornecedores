# Board — comparador-precos-fornecedores

> Único escritor: o PM. Atualizado em 2026-12-04. Sprint atual: **2026-S49** (milestone no GitHub).
> WIP de execução: 2 (D5). Colunas do `docs/GESTAO.md` §2.

| Frente | Issue | Coluna | Sessão | PR | Depende de |
|---|---|---|---|---|---|
| F1 · fundacao | #3 | Concluída (2026-12-03) | arquivada | #9 (merge 68cf2e9) | — |
| F2 · painel-fornecedor | #4 | Concluída (2026-12-04) | arquivada | #11 (merge af66b9a) | F1 ✓ |
| F3 · comparacao | #5 | Execução (devolvida em 2026-12-04, 4 bloqueantes) | ativa | #10 | F1 ✓ |
| F4 · comprador (busca, filtros, favoritos, WhatsApp) | #6 | Pronta | — | — | F3 |
| F5 · readme-demo | #7 | Pronta | — | — | F2, F4 |

## Opções (acabamento, sem frente ainda)
- Validar o `id` nas Server Actions de editar e excluir oferta (`src/app/fornecedor/acoes.ts:39,50`; revisão do #11).
- Unificar os tokens de sucesso e destaque no `globals.css` (#10 × #11 criaram pares escuros divergentes).
- Unificar o mapeamento de linha de oferta em `src/lib/ofertas/` (`escrita.ts` × `leitura.ts`).

## Decisões
- #13 agrupamento aceita a omissão de especificação (regra "contida"); medida conflitante nunca agrupa.

## Riscos abertos
- #1 `node:sqlite` no build do Next.js e na Vercel (exposição 6)
- #2 agrupamento juntar produtos diferentes (exposição 6)

## Baseline do build (PR #9, 2026-12-03)
6 rotas, todas dinâmicas (`ƒ`): o layout lê o cookie de perfil para o cabeçalho. Fonte: corpo do PR #9 e revisão do pm-revisor.
