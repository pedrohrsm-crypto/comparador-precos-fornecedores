import type { Metadata } from 'next'
import { PackageOpen } from 'lucide-react'
import { Aviso } from '@/components/ui/Aviso'
import { BotaoLink } from '@/components/ui/Botao'
import { EstadoVazio } from '@/components/ui/Estados'
import Link from 'next/link'
import { banco } from '@/lib/db'
import { MENSAGEM_SOMENTE_LEITURA } from '@/lib/demo'
import { formatarCentavos } from '@/lib/dinheiro'
import { fornecedorDoUsuario, listarOfertasDoFornecedor } from '@/lib/ofertas/escrita'
import { formatarDataHora } from '@/lib/ofertas/apresentacao'
import { usuarioAtual } from '@/lib/sessao'
import { AcessoNegado } from './AcessoNegado'
import estilos from './fornecedor.module.css'
import { Mensagem } from './Mensagem'

export const metadata: Metadata = { title: 'Painel do fornecedor' }

// `Map`: a chave vem da URL (`?ok=__proto__` não pode achar nada no protótipo; 04 8.5).
const AVISOS: ReadonlyMap<string, string> = new Map([
  ['criada', 'Oferta criada.'],
  ['editada', 'Oferta atualizada.'],
  ['excluida', 'Oferta excluída.'],
])

type Props = { searchParams: Promise<{ ok?: string | string[]; erro?: string | string[] }> }

export default async function FornecedorPage({ searchParams }: Props) {
  const usuario = await usuarioAtual()
  const fornecedorId = fornecedorDoUsuario(usuario)
  if (usuario === null || fornecedorId === null) return <AcessoNegado />

  const { ok, erro } = await searchParams
  const aviso = typeof ok === 'string' ? AVISOS.get(ok) : undefined
  const ofertas = listarOfertasDoFornecedor(banco(), fornecedorId)

  return (
    <div className={estilos.painel}>
      <div className={estilos.topo}>
        <h1>Painel do fornecedor</h1>
        <div className={estilos.acoes}>
          <BotaoLink href="/fornecedor/nova">Nova oferta</BotaoLink>
          <BotaoLink href="/fornecedor/importar" variante="secundario">
            Importar CSV
          </BotaoLink>
        </div>
      </div>
      <p className="texto-suave">
        Ofertas de <strong>{usuario.fornecedorNome}</strong>: {ofertas.length === 1 ? '1 oferta' : `${ofertas.length} ofertas`}.
      </p>

      {aviso && <Mensagem tipo="sucesso">{aviso}</Mensagem>}
      {erro === 'somente-leitura' && <Aviso alerta>{MENSAGEM_SOMENTE_LEITURA}</Aviso>}
      {erro === 'oferta' && (
        <Mensagem tipo="erro">Não foi possível alterar essa oferta: ela não existe mais ou não é sua.</Mensagem>
      )}

      {ofertas.length === 0 ? (
        <EstadoVazio
          titulo="Você ainda não publicou ofertas"
          icone={<PackageOpen size="1.5rem" strokeWidth={1.75} aria-hidden="true" />}
          acao={
            <div className={estilos.acoes}>
              <BotaoLink href="/fornecedor/nova">Nova oferta</BotaoLink>
              <BotaoLink href="/fornecedor/importar" variante="secundario">
                Importar CSV
              </BotaoLink>
            </div>
          }
        >
          <p>Cadastre uma oferta à mão ou importe o catálogo inteiro de uma vez por um arquivo CSV.</p>
        </EstadoVazio>
      ) : (
        <div className={`${estilos.moldura} ${estilos.rolagem}`}>
        <table className={estilos.tabela}>
          <caption className={estilos.somenteLeitor}>Ofertas de {usuario.fornecedorNome}</caption>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">Categoria</th>
              <th scope="col" className={estilos.numero}>
                Preço
              </th>
              <th scope="col" className={estilos.numero}>
                Estoque
              </th>
              <th scope="col">Atualizado em</th>
              <th scope="col">
                <span className={estilos.somenteLeitor}>Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {ofertas.map((oferta) => (
              <tr key={oferta.id}>
                <td data-rotulo="Nome" className={estilos.dado}>
                  {oferta.nome}
                </td>
                <td data-rotulo="Categoria">{oferta.categoria}</td>
                <td data-rotulo="Preço" className={`${estilos.numero} ${estilos.dado}`}>
                  {formatarCentavos(oferta.precoCentavos)} / {oferta.unidade}
                </td>
                <td data-rotulo="Estoque" className={`${estilos.numero} ${estilos.dado}`}>
                  {oferta.estoque}
                </td>
                <td data-rotulo="Atualizado em">{formatarDataHora(oferta.atualizadoEm)}</td>
                <td data-rotulo="Ações">
                  <Link href={`/fornecedor/${oferta.id}/editar`} className={estilos.linkTabela}>
                    Editar<span className={estilos.somenteLeitor}> {oferta.nome}</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  )
}
