// Guardas de acesso, puras (sem banco, sem cookie): a mesma regra vale na tela e na Server Action.

export type Papel = 'comprador' | 'fornecedor'

export type UsuarioAcesso = { id: number; papel: Papel; fornecedorId: number | null }

export type OfertaAcesso = { fornecedorId: number }

/** Só o fornecedor dono da oferta pode editá-la. Comprador e visitante sem perfil, nunca. */
export function podeEditarOferta(usuario: UsuarioAcesso | null, oferta: OfertaAcesso): boolean {
  return usuario !== null && usuario.papel === 'fornecedor' && usuario.fornecedorId === oferta.fornecedorId
}

/** Só comprador favorita. */
export function podeFavoritar(usuario: UsuarioAcesso | null): boolean {
  return usuario !== null && usuario.papel === 'comprador'
}
