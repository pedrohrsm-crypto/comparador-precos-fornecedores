'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { banco } from '@/lib/db'
import { alternarFavorito } from '@/lib/favoritos'
import { usuarioAtual } from '@/lib/sessao'

/**
 * Favorita a oferta `ofertaId` (vinculado com `bind`) ou, se já era favorita, remove. A guarda é a de
 * `alternarFavorito`, conferida pelo perfil do cookie: o botão escondido na tela não é segurança.
 */
export async function alternarFavoritoAcao(ofertaId: number): Promise<void> {
  const resultado = alternarFavorito(banco(), await usuarioAtual(), ofertaId)
  if (!resultado.ok && resultado.motivo === 'proibido') redirect('/entrar')
  // Oferta excluída entre a página e o clique: nada a gravar; a página nova já não traz a oferta.
  revalidatePath('/comparar')
  revalidatePath('/favoritos')
}
