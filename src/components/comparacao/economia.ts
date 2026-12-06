// Textos da economia de um grupo: só formatação; os números vêm do módulo da comparação.
import type { Grupo, OfertaBase } from '@/lib/comparacao'
import { formatarCentavos } from '@/lib/dinheiro'

/** Percentual arredondado; economia positiva que arredonda para 0 vira "menos de 1%". */
export function percentual(grupo: Grupo<OfertaBase>): string {
  return grupo.diferencaPercentual === 0 ? 'menos de 1%' : `${grupo.diferencaPercentual}%`
}

/** "− R$ 125,10 (6%)": a economia da 1ª linha; vazio quando não há economia. */
export function economiaDaLinha(grupo: Grupo<OfertaBase>): string | null {
  return grupo.economiaCentavos > 0 ? `− ${formatarCentavos(grupo.economiaCentavos)} (${percentual(grupo)})` : null
}
