# Gestão — comparador-precos-fornecedores

> Kanban e PMBOK 8 adaptados (framework, seção 09). **Escala:** S
> **Atualizado em:** 2026-12-03 · **Dono:** Pedro · **PM:** sessão "PM · comparador-precos-fornecedores (MVP de portfólio)"
>
> Este é o **único** documento de gestão mantido à mão. Riscos e decisões são **issues**
> (`risco`, `decisao`); o quadro é `docs/BOARD.md` + milestone da sprint (desvio no `CLAUDE.md`);
> o relatório semanal fica em `docs/sprints/`.

## 1. Tese do produto (Governança)
- **Problema e para quem:** o comprador de uma empresa (B2B) recebe a mesma mercadoria de vários fornecedores, cada um escrevendo o nome do produto de um jeito, e perde tempo para descobrir quem vende mais barato e tem estoque. O fornecedor quer publicar o catálogo sem digitar item por item.
- **Objetivo do próximo marco (MVP):** comparador de ponta a ponta com dados fictícios: perfis comprador e fornecedor; painel do fornecedor (produto, preço, estoque, importação de CSV); comparação que agrupa ofertas do mesmo produto por semelhança de texto e ordena pelo menor preço; busca e filtros; contato por WhatsApp (link `wa.me`); favoritos.
- **Critério de sucesso (valor, não esforço):** um avaliador abre o README, roda `npm ci && npm run db:reset && npm run dev` (ou abre a demo) e, em menos de 2 minutos, encontra o menor preço de um produto escrito de 3 formas diferentes por 3 fornecedores. Prova: e2e "comparar" verde e GIF no README.
- **Limites:** prazo de referência de 2 semanas (até 17-Dez-2026) · orçamento R$ 0 (sem banco online; Vercel gratuita) · tempo do dono: só a validação final.
- **Fora do escopo:** login real, pagamento, pedido de compra, chat, notificação, multiempresa, dado pessoal real.

## 2. Definição de Fluxo (Kanban)
| Coluna | Entra quando | Limite de WIP |
|---|---|---|
| Opções | Ideia ou achado registrado | — |
| Pronta para começar | Issue `frente` com brief e critério de aceite verificável | 5 |
| *— ponto de compromisso —* | | |
| Execução | Sessão de frente criada | **2** (D5 do programa) |
| Integração | PR com CI verde, aguardando o `pm-revisor` | 2 |
| Concluída | Integrada na `main` por merge commit | — |

**Definição de Pronto para começar:** brief com fronteira · critério de aceite verificável · classe de serviço · dependências integradas.
**Definição de Concluído:** DoD do template de PR + CI verde + veredito `aprovar` + merge commit. A coluna "Validação com cliente" é dispensada: não há cliente; quem valida o produto final é o Pedro.
**Bloqueio:** label `bloqueado`; continua contando no WIP. Bloqueio real (acesso, conta paga, decisão legal) vai ao Maestro (D6).

## 3. Classes de serviço
| Classe | Label | Política |
|---|---|---|
| Urgente | `urgente` | Fura o WIP; no máximo 1; post-mortem obrigatório |
| Data fixa | `data-fixa` | Começa na data-limite menos o tempo de ciclo p85 |
| Padrão | — | Ordem por dependência e custo do atraso |
| Estrutural | `estrutural` | Cerca de 20% da capacidade reservada |

## 4. Cadências
| Cadência | Quando | Pauta |
|---|---|---|
| Revisão do quadro | Início de cada turno do PM | Frentes em execução, PRs abertos, rate limit (`get_session`) |
| Sprint (semana ISO) | Fecha na segunda | `gerencia sprint fechar` → `docs/sprints/AAAA-Sss.md`; sem apresentação ao Pedro (D6) |
| Fechamento do MVP | D7 cumprida e CI verde na `main` | Aviso "MVP PRONTO" ao Maestro |

## 5. Marcos e go/no-go
| Marco | Data-alvo | Critério de go/no-go |
|---|---|---|
| M0 — base | 2026-12-03 | CLAUDE.md, GESTAO, templates, CI e labels na `main` |
| M1 — fundação | 2026-12-05 | App sobe, banco com seed, 4 portões verdes no CI |
| M2 — funcionalidades | 2026-12-11 | Painel do fornecedor, CSV, comparação, busca, filtros, favoritos e WhatsApp integrados |
| M3 — MVP pronto | 2026-12-17 | README com prints e GIF, CI verde na `main`, demo na Vercel se a conta estiver conectada |

## 6. Orçamento mensal (Finanças)
| Item | Previsto | Limite ou cota | Alerta |
|---|---|---|---|
| IA (plano fixo: conta a cota, não o caixa) | sessões de frente, no máximo 2 em paralelo | fatia do Maestro | `rate_limit_info` em `allowed_warning` segura frente nova (D5) |
| GitHub Actions | repositório público: minutos gratuitos | — | — |
| Hospedagem | Vercel gratuita, só se já conectada | R$ 0 | — |

## 7. Partes interessadas
| Quem | Interesse | Como é ouvido | Frequência |
|---|---|---|---|
| Pedro (dono) | Portfólio no LinkedIn | Valida só o trabalho final (D6) | No marco M3 |
| Maestro dos MVPs | Padrão e cota entre os 7 MVPs | Trigger "BLOQUEIO" ou "MVP PRONTO" para a sessão do Maestro | Por evento |
| Recrutador ou avaliador | Ler o código e ver o produto rodando | README, prints, GIF e demo | — |

## 8. Recursos e capacidade
- **Capacidade:** até 2 sessões de frente em paralelo (D5) · dono: só a validação final.
- **Latência de decisão do dono:** não se aplica (decisões já dadas no brief de 03-Dez-2026).

## 9. Linha de base das métricas de fluxo
| Data | WIP | Vazão/semana | Idade máxima | Tempo de ciclo mediano / p85 |
|---|---|---|---|---|
| 2026-12-03 | 0 | 0 | — | — (projeto aberto hoje) |
