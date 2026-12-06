import { Lock } from 'lucide-react'
import { BotaoLink } from '@/components/ui/Botao'
import { Cartao } from '@/components/ui/Cartao'
import estilos from './fornecedor.module.css'

/** Mostrada a quem abre uma rota do fornecedor sem o perfil de fornecedor (comprador ou visitante). */
export function AcessoNegado() {
  return (
    <section aria-labelledby="titulo-pagina">
      <h1 id="titulo-pagina">Painel do fornecedor</h1>
      <Cartao className={estilos.acessoNegado}>
        <Lock aria-hidden="true" size="1.5rem" strokeWidth={1.75} />
        <div>
          <p>Esta área é só para perfis de fornecedor. Escolha um perfil de fornecedor de demonstração para publicar e atualizar ofertas.</p>
          <BotaoLink href="/entrar?papel=fornecedor">Entrar como fornecedor</BotaoLink>
        </div>
      </Cartao>
    </section>
  )
}
