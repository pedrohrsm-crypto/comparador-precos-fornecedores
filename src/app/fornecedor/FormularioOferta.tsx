'use client'

import { useActionState } from 'react'
import { Botao } from '@/components/ui/Botao'
import { Campo } from '@/components/ui/Campo'
import type { CampoOferta } from '@/lib/ofertas/validar'
import estilos from './fornecedor.module.css'
import { Mensagem } from './Mensagem'
import type { EstadoFormulario } from './tipos'

type Props = {
  /** Server Action já vinculada ao id (edição) ou direta (criação). */
  acao: (estado: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>
  inicial: EstadoFormulario
  categorias: string[]
  rotuloDoBotao: string
}

const ROTULOS: Record<CampoOferta, string> = {
  nome: 'Nome do produto',
  marca: 'Marca (opcional)',
  categoria: 'Categoria',
  unidade: 'Unidade',
  preco: 'Preço (R$)',
  estoque: 'Estoque',
}

export function FormularioOferta({ acao, inicial, categorias, rotuloDoBotao }: Props) {
  const [estado, formAction, pendente] = useActionState(acao, inicial)
  const { erros, valores } = estado

  // O React 19 reinicia o formulário depois de cada envio: os campos voltam ao `defaultValue`. Como ele
  // vem do estado devolvido pelo servidor, o que a pessoa digitou reaparece em vez de ficar vazio.
  const campo = (nome: CampoOferta, opcoes: { dica?: string; lista?: string; modoDeEntrada?: 'decimal' | 'numeric' } = {}) => (
    <Campo
      id={`campo-${nome}`}
      name={nome}
      type="text"
      rotulo={ROTULOS[nome]}
      erro={erros[nome]}
      dica={opcoes.dica}
      defaultValue={valores[nome]}
      list={opcoes.lista}
      inputMode={opcoes.modoDeEntrada}
      autoComplete="off"
    />
  )

  return (
    <form action={formAction} className={estilos.formulario} noValidate>
      {estado.geral && <Mensagem tipo="erro">{estado.geral}</Mensagem>}
      {campo('nome')}
      {campo('marca', { dica: 'Como está na embalagem. Ofertas de marcas diferentes nunca são comparadas entre si.' })}
      {campo('categoria', { lista: 'categorias-conhecidas', dica: 'Escolha uma sugestão ou escreva a sua.' })}
      <datalist id="categorias-conhecidas">
        {categorias.map((categoria) => (
          <option key={categoria} value={categoria} />
        ))}
      </datalist>
      <div className={estilos.linhaDupla}>
        {campo('unidade', { dica: 'Por exemplo: un, kg, cx.' })}
        {campo('preco', { modoDeEntrada: 'decimal', dica: 'Por exemplo: 12,90.' })}
        {campo('estoque', { modoDeEntrada: 'numeric' })}
      </div>
      <div>
        <Botao type="submit" disabled={pendente}>
          {pendente ? 'Salvando…' : rotuloDoBotao}
        </Botao>
      </div>
    </form>
  )
}
