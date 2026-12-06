import type { Metadata } from 'next'
import type { Papel } from '@/lib/acesso'
import { Aviso } from '@/components/ui/Aviso'
import { Botao } from '@/components/ui/Botao'
import { listarUsuarios, type Usuario } from '@/lib/sessao'
import { entrarComo, sair } from './acoes'
import estilos from './entrar.module.css'

export const metadata: Metadata = { title: 'Escolher perfil' }

const GRUPOS: Record<Papel, { titulo: string; descricao: string }> = {
  comprador: { titulo: 'Compradores', descricao: 'Comparam preços e salvam ofertas favoritas.' },
  fornecedor: { titulo: 'Fornecedores', descricao: 'Publicam e atualizam as próprias ofertas.' },
}

type Props = { searchParams: Promise<{ papel?: string | string[]; erro?: string | string[] }> }

export default async function EntrarPage({ searchParams }: Props) {
  const { papel, erro } = await searchParams
  const usuarios = listarUsuarios()
  const ordem: Papel[] = papel === 'fornecedor' ? ['fornecedor', 'comprador'] : ['comprador', 'fornecedor']

  return (
    <>
      <h1>Escolha um perfil de demonstração</h1>
      <p className="texto-suave">
        Não há login nesta demonstração. Escolha uma pessoa fictícia para ver o app como ela vê; dá para trocar a
        qualquer momento.
      </p>

      {erro === 'perfil' && (
        <Aviso alerta>Esse perfil não existe mais. Escolha outro da lista.</Aviso>
      )}

      {ordem.map((grupo) => (
        <GrupoDePerfis
          key={grupo}
          papel={grupo}
          usuarios={usuarios.filter((u) => u.papel === grupo)}
        />
      ))}

      <form action={sair} className={estilos.sair}>
        <Botao type="submit" variante="secundario">
          Sair do perfil
        </Botao>
      </form>
    </>
  )
}

function GrupoDePerfis({ papel, usuarios }: { papel: Papel; usuarios: Usuario[] }) {
  const { titulo, descricao } = GRUPOS[papel]
  const idTitulo = `grupo-${papel}`
  return (
    <section aria-labelledby={idTitulo} className={estilos.grupo}>
      <h2 id={idTitulo}>{titulo}</h2>
      <p className="texto-suave">{descricao}</p>
      <ul className={estilos.lista}>
        {usuarios.map((u) => (
          <li key={u.id} className={estilos.item}>
            <form action={entrarComo}>
              <input type="hidden" name="usuarioId" value={u.id} />
              <Botao type="submit" variante="secundario" className={estilos.botao}>
                <span>Entrar como {u.nome}</span>
                {u.fornecedorNome && <span className={estilos.empresa}>{u.fornecedorNome}</span>}
              </Botao>
            </form>
          </li>
        ))}
      </ul>
    </section>
  )
}
