// A biblioteca `gifenc` não traz tipos. Só o que o script de capturas usa.
declare module 'gifenc' {
  export type Paleta = number[][]
  export type FormatoDeCor = 'rgb565' | 'rgb444' | 'rgba4444'

  export type OpcoesDoQuadro = {
    palette?: Paleta
    /** Atraso do quadro, em milissegundos. */
    delay?: number
    /** 0 = repete para sempre. */
    repeat?: number
  }

  export type CodificadorGif = {
    writeFrame(indices: Uint8Array, largura: number, altura: number, opcoes?: OpcoesDoQuadro): void
    finish(): void
    bytes(): Uint8Array
  }

  const gifenc: {
    GIFEncoder(opcoes?: { auto?: boolean; initialCapacity?: number }): CodificadorGif
    quantize(rgba: Uint8Array | Uint8ClampedArray, maximoDeCores: number, opcoes?: { format?: FormatoDeCor }): Paleta
    applyPalette(rgba: Uint8Array | Uint8ClampedArray, paleta: Paleta, formato?: FormatoDeCor): Uint8Array
  }
  export default gifenc
}
