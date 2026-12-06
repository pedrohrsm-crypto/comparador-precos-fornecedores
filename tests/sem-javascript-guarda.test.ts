// /comparar e /favoritos funcionam sem JavaScript (busca, filtros por URL, gaveta por :target, favoritar por formulário).
// Um `loading.tsx` põe a página atrás de um limite de Suspense: o servidor envia o esqueleto e entrega o conteúdo escondido,
// que só aparece quando um script o troca de lugar. Sem script a pessoa ficaria olhando o esqueleto. Por isso o arquivo não existe.
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('rotas do comprador sem JavaScript', () => {
  it.each(['src/app/comparar', 'src/app/favoritos'])('%s não tem loading.tsx', (pasta) => {
    expect(existsSync(`${pasta}/loading.tsx`), `${pasta}/loading.tsx esconde o conteúdo de quem não roda JavaScript`).toBe(false)
  })
})
