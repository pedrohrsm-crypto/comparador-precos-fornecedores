# Comparador de Preços de Fornecedores

Comparador de preços B2B (MVP de portfólio): fornecedores publicam produtos, preço e estoque; compradores
veem as ofertas do mesmo produto agrupadas, mesmo quando cada fornecedor escreve o nome de um jeito, e
ordenadas do menor para o maior preço.

> Em construção. Plano em [`docs/GESTAO.md`](docs/GESTAO.md) e andamento em [`docs/BOARD.md`](docs/BOARD.md).
> Todos os nomes de empresa, produto e telefone dos dados de demonstração são fictícios.

## Como rodar

Requisito: Node 24 (`.nvmrc`). O banco é SQLite pelo módulo embutido `node:sqlite`: nada nativo para compilar.

```bash
npm ci
npm run db:reset   # apaga, migra e semeia data/app.db com os dados fictícios
npm run dev        # http://localhost:3000 — escolha um perfil em /entrar
```

O banco também se cria sozinho: se o arquivo de `DATABASE_PATH` não existe ou está vazio, a primeira
requisição aplica as migrations (`db/migrations/`) e o seed (`db/seed/`). Veja `.env.example`.

| Comando | O que faz |
|---|---|
| `npm run lint` | ESLint (sai vazio quando limpo) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest: dinheiro, acesso, migrations e seed num banco em memória |
| `npm run e2e` | Playwright em 1280 px e 360 px; recria `data/e2e.db`, faz o build e sobe `next start` na porta 3100 |
| `npm run build` / `npm start` | build e servidor de produção |

Não há login: os perfis de demonstração (2 compradores e 1 usuário por fornecedor) ficam num cookie `perfil`.
