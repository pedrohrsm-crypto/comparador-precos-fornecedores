import { Aviso } from './ui/Aviso'

type Props = { titulo: string; descricao: string }

/** Página provisória das rotas que outras frentes vão construir. */
export function EmConstrucao({ titulo, descricao }: Props) {
  return (
    <section aria-labelledby="titulo-pagina">
      <h1 id="titulo-pagina">{titulo}</h1>
      <p>{descricao}</p>
      <Aviso>Em construção.</Aviso>
    </section>
  )
}
