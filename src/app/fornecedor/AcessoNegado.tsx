import Link from 'next/link'

/** Mostrada a quem abre uma rota do fornecedor sem o perfil de fornecedor (comprador ou visitante). */
export function AcessoNegado() {
  return (
    <section aria-labelledby="titulo-pagina">
      <h1 id="titulo-pagina">Painel do fornecedor</h1>
      <p>Esta área é só para perfis de fornecedor. Escolha um perfil de fornecedor de demonstração para publicar e atualizar ofertas.</p>
      <p>
        <Link href="/entrar?papel=fornecedor" className="botao">
          Entrar como fornecedor
        </Link>
      </p>
    </section>
  )
}
