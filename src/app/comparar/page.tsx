import type { Metadata } from 'next'
import { connection } from 'next/server'
import { CartaoGrupo } from '@/components/comparacao/CartaoGrupo'
import estilos from '@/components/comparacao/comparacao.module.css'
import { agrupar } from '@/lib/comparacao'
import { banco } from '@/lib/db'
import { lerOfertas } from '@/lib/ofertas/leitura'

export const metadata: Metadata = { title: 'Comparar' }

// Aberta a qualquer perfil, inclusive visitante sem cookie: comparar não exige escolher perfil.
export default async function CompararPage() {
  // O driver do banco é síncrono: sem isto a consulta rodaria no build (pré-renderização).
  await connection()
  const grupos = agrupar(lerOfertas(banco()))
  return (
    <section aria-labelledby="titulo-pagina">
      <h1 id="titulo-pagina">Comparar preços</h1>
      <p>
        Cada cartão reúne as ofertas do mesmo produto, mesmo quando os fornecedores escrevem o nome de jeitos
        diferentes. A primeira linha é a mais barata; as ofertas sem estoque ficam no fim.
      </p>
      {grupos.length === 0 ? (
        <p className="aviso">Nenhuma oferta publicada ainda.</p>
      ) : (
        <ol className={estilos.lista} aria-label="Produtos, os com mais fornecedores primeiro">
          {grupos.map((grupo) => (
            <li key={grupo.chave}>
              <CartaoGrupo grupo={grupo} />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
