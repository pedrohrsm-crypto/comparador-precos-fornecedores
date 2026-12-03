import Link from 'next/link'
import estilos from './page.module.css'

export default function Home() {
  return (
    <section aria-labelledby="titulo-home" className={estilos.home}>
      <h1 id="titulo-home">Compare o preço do mesmo produto entre fornecedores</h1>
      <p>Fornecedores publicam seus produtos com preço e estoque, cada um escrevendo o nome do seu jeito.</p>
      <p>O comparador junta as ofertas da mesma mercadoria e mostra do menor para o maior preço.</p>
      <p>Você salva as melhores ofertas e fala direto com o fornecedor pelo WhatsApp.</p>

      <div className={estilos.acoes}>
        <Link href="/entrar?papel=comprador" className="botao">
          Sou comprador
        </Link>
        <Link href="/entrar?papel=fornecedor" className="botao botao-secundario">
          Sou fornecedor
        </Link>
      </div>

      <p className="aviso">
        Demonstração com dados fictícios: empresas, produtos, preços e telefones são inventados. Não há login: você escolhe
        um perfil de exemplo.
      </p>
    </section>
  )
}
