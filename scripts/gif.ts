// Monta o GIF da demonstração a partir de quadros PNG, em JavaScript puro (sem ffmpeg nem binário baixado).
// Uma paleta só para o GIF inteiro, montada com amostras de todos os quadros: o arquivo fica pequeno e as
// cores não piscam de um quadro para o outro.
import gifenc from 'gifenc'
import { PNG } from 'pngjs'

const { GIFEncoder, quantize, applyPalette } = gifenc

export type Quadro = { png: Buffer; atrasoMs: number }

/** Um pixel a cada `PASSO` entra na amostra que define a paleta. */
const PASSO = 5

export function montarGif(quadros: readonly Quadro[]): Uint8Array {
  if (quadros.length === 0) throw new RangeError('O GIF precisa de ao menos um quadro.')
  const imagens = quadros.map((q) => PNG.sync.read(q.png))
  const { width: largura, height: altura } = imagens[0]!
  for (const [i, imagem] of imagens.entries()) {
    if (imagem.width !== largura || imagem.height !== altura) {
      throw new RangeError(`O quadro ${i} tem ${imagem.width}x${imagem.height}; o primeiro tem ${largura}x${altura}.`)
    }
  }

  const amostra = new Uint8Array(imagens.reduce((soma, imagem) => soma + Math.ceil(imagem.data.length / (4 * PASSO)) * 4, 0))
  let escrito = 0
  for (const imagem of imagens) {
    for (let pixel = 0; pixel < imagem.data.length; pixel += 4 * PASSO) {
      amostra.set(imagem.data.subarray(pixel, pixel + 4), escrito)
      escrito += 4
    }
  }
  const paleta = quantize(amostra.subarray(0, escrito), 256)

  const gif = GIFEncoder()
  for (const [i, imagem] of imagens.entries()) {
    const indices = applyPalette(imagem.data, paleta)
    gif.writeFrame(indices, largura, altura, { palette: i === 0 ? paleta : undefined, delay: quadros[i]!.atrasoMs, repeat: 0 })
  }
  gif.finish()
  return gif.bytes()
}
