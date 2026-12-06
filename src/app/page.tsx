import { IlustracaoAgrupamento } from '@/components/IlustracaoAgrupamento'
import { Aviso } from '@/components/ui/Aviso'
import { BotaoLink } from '@/components/ui/Botao'
import estilos from './page.module.css'

export default function Home() {
  return (
    <section aria-labelledby="titulo-home" className={estilos.home}>
      <div className={estilos.texto}>
        <h1 id="titulo-home">Compare o preço do mesmo produto entre fornecedores</h1>
        <p>Fornecedores publicam seus produtos com preço e estoque, cada um escrevendo o nome do seu jeito.</p>
        <p>O comparador junta as ofertas da mesma mercadoria e mostra do menor para o maior preço.</p>
        <p>Você salva as melhores ofertas e fala direto com o fornecedor pelo WhatsApp.</p>

        <div className={estilos.acoes}>
          <BotaoLink href="/entrar?papel=comprador">Sou comprador</BotaoLink>
          <BotaoLink href="/entrar?papel=fornecedor" variante="secundario">
            Sou fornecedor
          </BotaoLink>
        </div>
      </div>

      <div className={estilos.ilustracao}>
        <IlustracaoAgrupamento />
      </div>

      <div className={estilos.nota}>
        <Aviso>
          Demonstração com dados fictícios: empresas, produtos, preços e telefones são inventados. Não há login: você
          escolhe um perfil de exemplo.
        </Aviso>
      </div>
    </section>
  )
}
