// Leituras de fornecedor para a vitrine do comprador (contato e filtro por UF).
import type { DatabaseSync } from 'node:sqlite'

/** Telefone (só dígitos) de cada fornecedor, por id. */
export function lerWhatsapps(db: DatabaseSync): Map<number, string> {
  const mapa = new Map<number, string>()
  for (const linha of db.prepare('SELECT id, whatsapp FROM fornecedores').all()) {
    mapa.set(Number(linha.id), String(linha.whatsapp))
  }
  return mapa
}

/** UFs dos fornecedores que têm ao menos uma oferta, em ordem alfabética. */
export function listarUfs(db: DatabaseSync): string[] {
  return db
    .prepare('SELECT DISTINCT f.uf FROM fornecedores f JOIN ofertas o ON o.fornecedor_id = f.id ORDER BY f.uf')
    .all()
    .map((linha) => String(linha.uf))
}
