# Passagem do PM — redesign visual (atualizar a cada integração)

> Para um PM novo retomar sem reler a conversa. Atualizado em 2026-12-06 10:50 UTC. Redesign concluído; falta só o aviso VISUAL PRONTO, se ainda não constar como enviado.

## Estado
- MVP pronto e entregue: `main` @ f485867, CI verde, demo somente leitura em https://comparador-precos-fornecedores.vercel.app (deploy automático da `main`). "MVP PRONTO" foi enviado ao Maestro antigo (04-Dez) e ao novo (05-Dez).
- Redesign: ordem do Maestro de 06-Dez. Guia em `docs/redesign/GUIA-VISUAL.md` e plano em `docs/redesign/PLANO.md`, os dois nesta branch (`pm/2026-S49-redesign`, ainda sem PR).
- Frentes: R1 #20 integrada (PR #23, 5b504b6; nome fictício agora Kávora); R2 #21 integrada (PR #24, f9ff142; desvios aceitos no último comentário da #21); R3 #22 em execução (sessão `session_016M95sbuogNc6UgmiKmaqy1`, branch `front/visual-fornecedor`).
- PR #12 (`.claude/settings.json`, permissões): aberto pela conta do Pedro; não integrado pelo PM, pendente com o Maestro.

## Como o PM trabalha aqui
- 1 frente ativa por vez (D5). Cada frente avisa "PR PRONTO" por disparo único para a sessão do PM.
- Revisão: subagente `pm-revisor` em worktree próprio no scratchpad (a skill `security-review` falha por falta de `origin/HEAD`; o revisor faz a revisão de segurança à mão). Veredito `aprovar` + CI verde → `gh api -X PUT .../pulls/<n>/merge -f merge_method=merge -f sha=<head>`.
- Devolutiva: comentário no PR (template `revisao.md`) + `create_trigger` de disparo único com `persistent_session_id` da sessão da frente.
- Depois do merge: fechar a issue, arquivar a sessão da frente, registrar no `docs/sprints/` e no `docs/BOARD.md` (nesta branch) e abrir a frente seguinte.
- Nomes de nível de modelo só no `CLAUDE.md`, em `.claude/`, nas issues e na linha `Sessão:` do PR; nos arquivos, "nível alto/padrão" (regra do `CLAUDE.md`).

## Próximos passos
1. Revisar e integrar R1 (#20) → abrir R2 (#21) → revisar e integrar → abrir R3 (#22) → revisar e integrar.
2. Conferir a demo republicada (somente leitura, visual novo) e a varredura de nomes de modelo da ordem do Maestro vazia (comando no `CLAUDE.md`, regra de identificador).
3. PR desta branch (registros do redesign) com o `pm-revisor`, depois merge.
4. Disparo único ao Maestro (`session_016M95sem4f62VFBh61RdCAq`): "VISUAL PRONTO: https://github.com/pedrohrsm-crypto/comparador-precos-fornecedores · https://comparador-precos-fornecedores.vercel.app · main <sha> · prints em docs/img · GIF em docs/img/demo.gif".
