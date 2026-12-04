# Planejamento com as áreas — comparador-precos-fornecedores

> Procedimento PFA-01, passo 1.0 (framework, capítulo 14). **Framework:** v2.0 · **Data:** 2026-12-03 · **Escala:** S
> **Aprovado pelo dono:** [x] pelo brief do Maestro de 03-Dez-2026 (D6 do programa: o brief vale como aceite).
>
> MVP de portfólio de 2 semanas, sem cliente, sem dado pessoal e sem dinheiro. As áreas que não se
> aplicam dizem o motivo.

## 0. O projeto em uma página
- **Problema e para quem:** compradores B2B comparam a mesma mercadoria entre fornecedores que escrevem o nome de formas diferentes (`docs/GESTAO.md` §1).
- **Tipo de produto** (capítulo 11, §5): SaaS web (demonstração)
- **Porte** (capítulo 16): curto — cronograma em `docs/CRONOGRAMA.md`
- **Primeiro marco e data:** MVP pronto em 2026-12-17
- **Fora do escopo:** login real, pagamento, pedido, chat, dado pessoal real.

## 1. UX/UI
- **Exige:** duas jornadas claras (comprador compara; fornecedor publica), layout responsivo a 360 px, contraste AA, foco visível, estados vazios e de erro com texto útil.
- **Arrisca:** tabela de comparação ilegível no celular → cartões empilhados abaixo de 640 px.
- **Mede:** e2e com viewport 360 px nas telas principais.
- **Portão:** e2e `comparar` em 360 px e 1280 px.
- **Fontes lidas:** `kit/docs/DIA_ZERO.md` §Esqueleto (7.2, 5.7).

## 2. Segurança
- **Exige:** SQL sempre parametrizado; validação de entrada (preço ≥ 0, estoque inteiro ≥ 0, CSV com limite de tamanho e de linhas); fornecedor só edita as próprias ofertas; nenhum segredo no repositório.
- **Arrisca:** importação de CSV com fórmula (`=`, `+`, `-`, `@` no início) — não há exportação no MVP, então o risco é baixo; registrar na seção "versão completa" do README.
- **Decidir:** sem login real (perfis de demonstração por cookie) — decisão dada no brief (D4).
- **Portão:** teste de que o fornecedor A não altera oferta do fornecedor B.
- **Fontes lidas:** `CLAUDE.md` §Regras inegociáveis.

## 3. DevOps
- **Exige:** CI no GitHub Actions com os 4 portões; Node 24 igual na bancada, no CI e na Vercel (`.nvmrc`).
- **Arrisca:** binário nativo baixado do GitHub no `npm ci` (bloqueado nas sessões na web) → banco por `node:sqlite` embutido.
- **Portão:** CI obrigatório verde antes do merge.
- **Fontes lidas:** `kit/docs/DIA_ZERO.md` §CI (4.1, 4.4).

## 4. Desempenho
- **Exige:** a comparação agrupa algumas centenas de ofertas do seed em memória, em menos de 100 ms; índice no SQLite para busca por fornecedor.
- **Mede:** teste unitário do agrupamento com 500 ofertas sintéticas e teto de tempo folgado.
- **Fontes lidas:** nenhuma específica; escala de demonstração.

## 5. Marketing
- **Exige:** README como estudo de caso (decisão vigente 11 do framework): problema, decisões técnicas, prints, GIF, "o que ficaria para a versão completa".
- **Mede:** critério de sucesso de valor no `GESTAO.md` §1.
- **Fontes lidas:** `project-manager/decisoes-vigentes.md` (11).

## 6. Suporte
- Não se aplica: demonstração sem usuário real e sem canal de atendimento (decisão vigente 12: projetos de portfólio sem cliente real ficam sem atendimento).

## 7. Back-end e dados
- **Exige:** modelo `usuario` (papel comprador | fornecedor), `fornecedor` (nome fictício, WhatsApp fictício), `oferta` (nome livre, preço em centavos, estoque, categoria, unidade), `favorito`; migrations SQL versionadas e `db:reset` idempotente.
- **Arrisca:** preço em ponto flutuante → centavos inteiros e formatação `pt-BR` num lugar só.
- **Portão:** testes de integração com banco em memória.
- **Fontes lidas:** `CLAUDE.md` §Regras inegociáveis ("uma regra de negócio mora em um lugar só").

## 8. Pagamentos
- Não se aplica: o MVP não cobra nem processa pagamento; o contato com o fornecedor sai pelo WhatsApp.

## 9. Privacidade e LGPD
- **Exige:** nenhum dado pessoal real. Números de WhatsApp do seed são fictícios e impossíveis (DDD `00`, faixa `5500900000xxx`; PR #16), nomes de fornecedor inventados.
- **Arrisca:** alguém cadastrar dado real na demo pública → a demo da Vercel é somente leitura ou reinicia o banco; registrar no README.
- **Fontes lidas:** brief do Maestro (D4: "sem dado pessoal").

## 10. Conflitos entre áreas
| Área A quer | Área B exige | Issue `decisao` |
|---|---|---|
| Demo pública na Vercel (Marketing) | Sem banco online (D4) | Resolvido pelo brief: demo só das telas, banco SQLite empacotado, somente leitura |

## 11. O que sai deste plano
- [x] Riscos abertos como issues `risco`
- [x] Portões no CI desde o primeiro PR de código
- [x] Critério de sucesso de valor no `GESTAO.md` §1
