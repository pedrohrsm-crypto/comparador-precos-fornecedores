// Ponto de entrada do módulo de comparação (puro: sem banco, sem React).
export { agrupar, compararOfertas, ehMenorPreco, LIMIAR_PADRAO, nomeRepresentativo } from './agrupar.ts'
export type { Grupo, OfertaBase, OpcoesAgrupamento } from './agrupar.ts'
export { especificacao, normalizar, termos } from './normalizar.ts'
export { especificacoesCompativeis } from './semelhanca.ts'
