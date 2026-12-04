import type { DatabaseSync } from 'node:sqlite'
import { escrever } from '../../src/lib/db/escrita.ts'
import { FORNECEDORES, OFERTAS, USUARIOS } from './dados.ts'

/**
 * Insere os dados fictícios. Deve rodar dentro de uma transação (quem chama é `prepararBanco`);
 * cada INSERT confere que afetou exatamente 1 linha.
 */
export function semear(db: DatabaseSync): { fornecedores: number; usuarios: number; ofertas: number } {
  const inserirFornecedor = db.prepare(
    'INSERT INTO fornecedores (id, nome, cidade, uf, whatsapp) VALUES (?, ?, ?, ?, ?)',
  )
  for (const f of FORNECEDORES) escrever(inserirFornecedor, [f.id, f.nome, f.cidade, f.uf, f.whatsapp])

  const inserirUsuario = db.prepare('INSERT INTO usuarios (id, nome, papel, fornecedor_id) VALUES (?, ?, ?, ?)')
  for (const u of USUARIOS) escrever(inserirUsuario, [u.id, u.nome, u.papel, u.fornecedorId])

  const inserirOferta = db.prepare(
    `INSERT INTO ofertas (fornecedor_id, nome, marca, categoria, unidade, preco_centavos, estoque)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
  for (const o of OFERTAS) {
    escrever(inserirOferta, [o.fornecedorId, o.nome, o.marca, o.categoria, o.unidade, o.precoCentavos, o.estoque])
  }

  return { fornecedores: FORNECEDORES.length, usuarios: USUARIOS.length, ofertas: OFERTAS.length }
}
