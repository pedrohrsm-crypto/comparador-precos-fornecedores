# Post do MVP no LinkedIn — rascunho para o Pedro publicar

> Escrito pelo PM em 2026-12-04 (cartão M, "Post do MVP"). Todo número tem fonte na tabela do fim.
> O Pedro revisa o tom e publica; nada aqui foi publicado.

---

**Comparar preço entre fornecedores parece fácil até cada um escrever o produto de um jeito.**

"Smartphone Kávora X10 128GB Preto", "Celular Kavora X10 128 GB - preto", "KAVORA X-10 128GB PRETO": para quem compra, é o mesmo item. Para uma busca comum, são três produtos diferentes. E o pior caso não é deixar de juntar: é juntar o 128GB com o 256GB e mostrar como "menor preço" um produto que não é o que o comprador pediu.

Construí um comparador de preços B2B como projeto de portfólio para explorar exatamente esse problema:

🔹 O fornecedor cadastra produtos, preço e estoque, ou importa um CSV com pré-visualização e erro por linha.
🔹 O comprador vê as ofertas do mesmo produto agrupadas e ordenadas da mais barata para a mais cara, com busca, filtros, favoritos e um botão que abre o WhatsApp do fornecedor com a mensagem pronta.
🔹 O agrupamento é um algoritmo próprio e explicável, sem IA: normalização do texto, semelhança por termos e trigramas, e uma **regra dura** que impede juntar ofertas com medidas, modelo ou marca diferentes.

O que mais me ensinou foi testar o que pode dar errado, não só o que deve dar certo:
• casos negativos obrigatórios (128GB × 256GB, X10 × X11, 110V × 220V, 500 ml × 1 L);
• um teste que exige zero grupos com marcas misturadas sobre todos os dados de exemplo;
• testes de desempenho com entradas adversariais: uma versão intermediária levava 75,9 s para comparar dois nomes de 57 caracteres; a versão final leva 0,2 ms.

Stack: Next.js + TypeScript, SQLite pelo módulo nativo do Node (sem dependência binária), Vitest, Playwright e GitHub Actions.

🔗 Demo somente leitura (dados fictícios): https://comparador-precos-fornecedores.vercel.app
💻 Código: https://github.com/pedrohrsm-crypto/comparador-precos-fornecedores

#portfolio #nextjs #typescript #desenvolvimentoweb

---

## Fontes dos números
| Número | Fonte |
|---|---|
| 75,9 s → 0,2 ms (2 nomes de 57 caracteres) | sonda do `pm-revisor` nas revisões do PR #17: 75,9 s em 94705e3 (rodada 1) e 0,2 ms em 8337429 (rodada 2, versão final). Os 0,3 ms da lição 2 do relatório são do código antes da frente (c8afd1c). |
| Zero grupos com marcas misturadas | revisão do PR #17 @ 8337429: 0 mistos em 48 grupos (seed + CSV de exemplo) |
| Casos negativos | `tests/` da comparação (PR #10) e issue #2 |
