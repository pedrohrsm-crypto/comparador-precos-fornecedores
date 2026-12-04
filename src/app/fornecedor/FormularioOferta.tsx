'use client'

import { useActionState } from 'react'
import type { CampoOferta } from '@/lib/ofertas/validar'
import estilos from './fornecedor.module.css'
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
  const campo = (nome: CampoOferta, opcoes: { dica?: string; lista?: string; modoDeEntrada?: 'decimal' | 'numeric' } = {}) => {
    const id = `campo-${nome}`
    const idErro = `${id}-erro`
    const idDica = `${id}-dica`
    const descricao = [erros[nome] ? idErro : null, opcoes.dica ? idDica : null].filter(Boolean).join(' ') || undefined
    return (
      <div className={estilos.campo}>
        <label htmlFor={id}>{ROTULOS[nome]}</label>
        <input
          id={id}
          name={nome}
          type="text"
          defaultValue={valores[nome]}
          list={opcoes.lista}
          inputMode={opcoes.modoDeEntrada}
          autoComplete="off"
          aria-invalid={erros[nome] ? true : undefined}
          aria-describedby={descricao}
        />
        {opcoes.dica && (
          <p id={idDica} className={estilos.dica}>
            {opcoes.dica}
          </p>
        )}
        {erros[nome] && (
          <p id={idErro} className={estilos.erro}>
            {erros[nome]}
          </p>
        )}
      </div>
    )
  }

  return (
    <form action={formAction} className={estilos.formulario} noValidate>
      {estado.geral && (
        <p role="alert" className={estilos['mensagem-erro']}>
          {estado.geral}
        </p>
      )}
      {campo('nome')}
      {campo('marca', { dica: 'Como está na embalagem. Ofertas de marcas diferentes nunca são comparadas entre si.' })}
      {campo('categoria', { lista: 'categorias-conhecidas', dica: 'Escolha uma sugestão ou escreva a sua.' })}
      <datalist id="categorias-conhecidas">
        {categorias.map((categoria) => (
          <option key={categoria} value={categoria} />
        ))}
      </datalist>
      <div className={estilos['linha-dupla']}>
        {campo('unidade', { dica: 'Por exemplo: un, kg, cx.' })}
        {campo('preco', { modoDeEntrada: 'decimal', dica: 'Por exemplo: 12,90.' })}
        {campo('estoque', { modoDeEntrada: 'numeric' })}
      </div>
      <div>
        <button type="submit" className="botao" disabled={pendente}>
          {pendente ? 'Salvando…' : rotuloDoBotao}
        </button>
      </div>
    </form>
  )
}
