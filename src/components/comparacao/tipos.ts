/** O que as linhas de oferta precisam saber do perfil e do banco para mostrar as ações do comprador. */
export type ContextoComprador = {
  podeFavoritar: boolean
  favoritos: ReadonlySet<number>
  /** Telefone (só dígitos) de cada fornecedor, por id. */
  whatsapps: ReadonlyMap<number, string>
}
