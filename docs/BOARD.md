# Board — comparador-precos-fornecedores

> Único escritor: o PM. Atualizado em 2026-12-04. Sprint atual: **2026-S49** (milestone no GitHub).
> WIP de execução: 2 (D5). Colunas do `docs/GESTAO.md` §2.

| Frente | Issue | Coluna | Sessão | PR | Depende de |
|---|---|---|---|---|---|
| F1 · fundacao | #3 | Concluída (2026-12-03) | arquivada | #9 (merge 68cf2e9) | — |
| F2 · painel-fornecedor | #4 | Concluída (2026-12-04) | arquivada | #11 (merge af66b9a) | F1 ✓ |
| F3 · comparacao | #5 | Concluída (2026-12-04, 3 rodadas de revisão) | arquivada | #10 (merge 7e9695c) | F1 ✓ |
| F4 · comprador (busca, filtros, favoritos, WhatsApp) | #6 | Concluída (2026-12-04) | arquivada | #16 (merge c8afd1c) | F3 ✓ |
| F6 · marca (regra dura por marca + endurecimento) | #15 | Execução (PR #17 devolvido em 2026-12-04: custo fatorial nos blocos AxBxC) | ativa | #17 | F3 ✓ |
| F5 · readme-demo | #7 | Execução (capturas finais depois do #17) | ativa | — | F2 ✓, F4 ✓, F6 |

## Opções (acabamento, sem frente ainda)
- Unificar os tokens de sucesso e destaque no `globals.css` (#10 × #11 criaram pares escuros divergentes).

## Decisões
- PM, 2026-12-04 (#6): os filtros valem por oferta, antes do agrupamento; o selo "Menor preço" é o do recorte filtrado.
- #14 marcas diferentes podem agrupar no MVP até a frente marca (#15); limite escrito no README.
- #13 agrupamento aceita a omissão de especificação (regra "contida"); medida conflitante nunca agrupa.

## Riscos abertos
- #1 `node:sqlite` no build do Next.js e na Vercel (exposição 6)
- #2 agrupamento juntar produtos diferentes (exposição 6)

## Baseline do build (PR #9, 2026-12-03)
6 rotas, todas dinâmicas (`ƒ`): o layout lê o cookie de perfil para o cabeçalho. Fonte: corpo do PR #9 e revisão do pm-revisor.
