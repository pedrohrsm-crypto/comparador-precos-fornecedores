# Board — comparador-precos-fornecedores

> Único escritor: o PM. Atualizado em 2026-12-04 (MVP pronto). Demo: https://comparador-precos-fornecedores.vercel.app Sprint atual: **2026-S49** (milestone no GitHub).
> WIP de execução: 1 a partir de 2026-12-04 21h (orientação do Maestro, D5). Colunas do `docs/GESTAO.md` §2.

| Frente | Issue | Coluna | Sessão | PR | Depende de |
|---|---|---|---|---|---|
| F1 · fundacao | #3 | Concluída (2026-12-03) | arquivada | #9 (merge 68cf2e9) | — |
| F2 · painel-fornecedor | #4 | Concluída (2026-12-04) | arquivada | #11 (merge af66b9a) | F1 ✓ |
| F3 · comparacao | #5 | Concluída (2026-12-04, 3 rodadas de revisão) | arquivada | #10 (merge 7e9695c) | F1 ✓ |
| F4 · comprador (busca, filtros, favoritos, WhatsApp) | #6 | Concluída (2026-12-04) | arquivada | #16 (merge c8afd1c) | F3 ✓ |
| F6 · marca (regra dura por marca + endurecimento) | #15 | Concluída (2026-12-04, 2 rodadas de revisão) | arquivada | #17 (merge e7ae42a) | F3 ✓ |
| F5 · readme-demo | #7 | Concluída (2026-12-04, 2 rodadas; inclui demo somente leitura) | arquivada | #18 (merge d868893) | F2 ✓, F4 ✓, F6 ✓ |

## Opções (acabamento, sem frente ainda)
- Unificar os tokens de sucesso e destaque no `globals.css` (#10 × #11 criaram pares escuros divergentes).

## Decisões
- PM, 2026-12-04 (#6): os filtros valem por oferta, antes do agrupamento; o selo "Menor preço" é o do recorte filtrado.
- #14 marcas diferentes podem agrupar no MVP até a frente marca (#15); limite escrito no README.
- #13 agrupamento aceita a omissão de especificação (regra "contida"); medida conflitante nunca agrupa.

## Riscos
- #1 fechado (não se materializou) · #2 fechado (mitigado; 0 grupos mistos)

## Baseline do build (PR #9, 2026-12-03)
6 rotas, todas dinâmicas (`ƒ`): o layout lê o cookie de perfil para o cabeçalho. Fonte: corpo do PR #9 e revisão do pm-revisor.

## Redesign visual (2026-12-06)
| Frente | Issue | Coluna | PR |
|---|---|---|---|
| R1 · visual-base | #20 | Concluída | #23 (5b504b6) |
| R2 · visual-comprador | #21 | Concluída | #24 (f9ff142) |
| R3 · visual-fornecedor | #22 | Concluída | #25 (f14fd8e) |
