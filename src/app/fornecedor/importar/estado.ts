import type { LinhaPlanejada } from '@/lib/ofertas/escrita'

/** Estado da tela de importação: cada envio troca o estado inteiro, então o resultado mais novo sempre vale. */
export type EstadoImportacao =
  | { fase: 'inicial' }
  | { fase: 'erro'; erro: string }
  | {
      fase: 'previa'
      /** O CSV já decodificado, devolvido no formulário de confirmação. O servidor lê e valida de novo. */
      texto: string
      linhas: LinhaPlanejada[]
      resumo: string
      aGravar: number
    }
  | { fase: 'concluida'; resumo: string }

export const ESTADO_INICIAL: EstadoImportacao = { fase: 'inicial' }
