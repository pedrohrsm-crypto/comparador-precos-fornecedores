'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { buscarUsuario, COOKIE_PERFIL, lerIdDePerfil } from '@/lib/sessao'

const UM_ANO_EM_SEGUNDOS = 60 * 60 * 24 * 365

/** Grava o perfil de demonstração escolhido e leva à área do papel. */
export async function entrarComo(formData: FormData): Promise<void> {
  const bruto = formData.get('usuarioId')
  const id = lerIdDePerfil(typeof bruto === 'string' ? bruto : null)
  const usuario = id === null ? null : buscarUsuario(id)
  if (!usuario) redirect('/entrar?erro=perfil')

  ;(await cookies()).set(COOKIE_PERFIL, String(usuario.id), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: UM_ANO_EM_SEGUNDOS,
  })
  redirect(usuario.papel === 'comprador' ? '/comparar' : '/fornecedor')
}

/** Esquece o perfil escolhido. */
export async function sair(): Promise<void> {
  ;(await cookies()).delete(COOKIE_PERFIL)
  redirect('/')
}
