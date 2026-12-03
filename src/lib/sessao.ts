import 'server-only'
import { cookies } from 'next/headers'
import type { UsuarioAcesso } from './acesso.ts'
import { banco } from './db/index.ts'

// Perfis de demonstração: NÃO é login. O cookie `perfil` guarda só o id do usuário fictício escolhido
// em /entrar. Qualquer visitante pode trocar de perfil; isso é proposital na demo (D4).

export const COOKIE_PERFIL = 'perfil'

export type Usuario = UsuarioAcesso & { nome: string; fornecedorNome: string | null }

/** Converte a linha do banco em `Usuario`, ou `null` se não houver linha. */
function paraUsuario(linha: Record<string, unknown> | undefined): Usuario | null {
  if (!linha) return null
  const papel = linha.papel
  if (papel !== 'comprador' && papel !== 'fornecedor') {
    throw new Error(`Papel desconhecido no banco: ${String(papel)}`)
  }
  return {
    id: Number(linha.id),
    nome: String(linha.nome),
    papel,
    fornecedorId: linha.fornecedor_id === null ? null : Number(linha.fornecedor_id),
    fornecedorNome: linha.fornecedor_nome === null ? null : String(linha.fornecedor_nome),
  }
}

const SELECT_USUARIO = `
  SELECT u.id, u.nome, u.papel, u.fornecedor_id, f.nome AS fornecedor_nome
  FROM usuarios u
  LEFT JOIN fornecedores f ON f.id = u.fornecedor_id`

/** Lê o id de um texto vindo de cookie ou formulário. Só inteiro positivo; o resto é `null`. */
export function lerIdDePerfil(valor: string | undefined | null): number | null {
  if (!valor || !/^[1-9]\d{0,9}$/.test(valor)) return null
  return Number(valor)
}

export function buscarUsuario(id: number): Usuario | null {
  return paraUsuario(banco().prepare(`${SELECT_USUARIO} WHERE u.id = ?`).get(id))
}

/** Todos os perfis de demonstração, compradores primeiro. */
export function listarUsuarios(): Usuario[] {
  return banco()
    .prepare(`${SELECT_USUARIO} ORDER BY CASE u.papel WHEN 'comprador' THEN 0 ELSE 1 END, f.nome, u.nome`)
    .all()
    .map((linha) => paraUsuario(linha)!)
}

/** O perfil escolhido neste navegador, ou `null` se não escolheu (ou o cookie aponta para ninguém). */
export async function usuarioAtual(): Promise<Usuario | null> {
  const id = lerIdDePerfil((await cookies()).get(COOKIE_PERFIL)?.value)
  return id === null ? null : buscarUsuario(id)
}
