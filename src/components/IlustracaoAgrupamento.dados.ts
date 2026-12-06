export type Trecho = string | { divergente: string }

/** As grafias de um produto do seed, como cada fornecedor escreveu; `divergente` leva o marca-texto. */
export const GRAFIAS: readonly { id: number; fornecedor: string; fornecedorId: number; trechos: Trecho[]; precoCentavos: number }[] = [
  { id: 1, fornecedor: 'Distribuidora Horizonte', fornecedorId: 1, trechos: [{ divergente: 'Smartphone' }, ' ', { divergente: 'Kávora' }, ' X10 128GB Preto'], precoCentavos: 189990 },
  { id: 2, fornecedor: 'Atacado Ponte Alta', fornecedorId: 2, trechos: [{ divergente: 'Celular' }, ' Kavora X10 ', { divergente: '128 GB - preto' }], precoCentavos: 184900 },
  { id: 3, fornecedor: 'Comercial Rio Sereno', fornecedorId: 3, trechos: [{ divergente: 'KAVORA X-10 128GB PRETO' }], precoCentavos: 179990 },
  { id: 5, fornecedor: 'Casa Vale Verde Atacadista', fornecedorId: 5, trechos: ['Smartphone Kavora X10 ', { divergente: '(128GB)' }, ' Preto'], precoCentavos: 192500 },
]

