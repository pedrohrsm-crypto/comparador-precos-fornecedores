'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { banco } from '@/lib/db'
import { enderecoComAviso } from '@/lib/demo'
import { alternarFavorito } from '@/lib/favoritos'
import { usuarioAtual } from '@/lib/sessao'

/**
 * Favorita a oferta `ofertaId` (vinculado com `bind`) ou, se já era favorita, remove. A guarda é a de
 * `alternarFavorito`, conferida pelo perfil do cookie: o botão escondido na tela não é segurança.
 */
export async function alternarFavoritoAcao(ofertaId: number): Promise<void> {
  const resultado = alternarFavorito(banco(), await usuarioAtual(), ofertaId)
  if (!resultado.ok && resultado.motivo === 'proibido') redirect('/entrar')
  if (!resultado.ok && resultado.motivo === 'somente-leitura') {
    // Demonstração pública: volta para a página de onde veio o clique, com o aviso.
    const cabecalhos = await headers()
    redirect(enderecoComAviso(cabecalhos.get('referer'), cabecalhos.get('host'), '/comparar'))
  }
  // Oferta excluída entre a página e o clique: nada a gravar; a página nova já não traz a oferta.
  revalidatePath('/comparar')
  revalidatePath('/favoritos')
}
