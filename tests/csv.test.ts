import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CABECALHO, decodificarCsv, erroDeTamanho, LIMITE_BYTES, LIMITE_LINHAS, lerCsvDeOfertas, type LinhaCsv } from '@/lib/csv/ofertas'
import { detectarSeparador, tokenizar } from '@/lib/csv/tokenizar'

function linhasOk(texto: string): LinhaCsv[] {
  const leitura = lerCsvDeOfertas(texto)
  if (!leitura.ok) throw new Error(`Esperava leitura ok, veio: ${leitura.erro}`)
  return leitura.linhas
}

function erroDoArquivo(texto: string): string {
  const leitura = lerCsvDeOfertas(texto)
  if (leitura.ok) throw new Error('Esperava erro no arquivo, mas a leitura passou')
  return leitura.erro
}

describe('lerCsvDeOfertas: separadores', () => {
  it('lê ponto e vírgula', () => {
    const linhas = linhasOk(`${CABECALHO}\nCaneta Aurora azul;Papelaria;cx;12,90;40\n`)
    expect(linhas).toEqual([
      {
        numero: 2,
        ok: true,
        oferta: { nome: 'Caneta Aurora azul', categoria: 'Papelaria', unidade: 'cx', precoCentavos: 1290, estoque: 40 },
      },
    ])
  })

  it('lê vírgula quando é o separador do arquivo (preço com ponto decimal)', () => {
    const linhas = linhasOk('nome,categoria,unidade,preco,estoque\nCaneta Aurora azul,Papelaria,cx,12.90,40\n')
    expect(linhas[0]).toMatchObject({ ok: true, oferta: { precoCentavos: 1290 } })
  })

  it('com vírgula como separador, o preço brasileiro precisa de aspas', () => {
    const linhas = linhasOk('nome,categoria,unidade,preco,estoque\nCaneta Aurora azul,Papelaria,cx,"12,90",40\n')
    expect(linhas[0]).toMatchObject({ ok: true, oferta: { precoCentavos: 1290 } })
  })

  it('detecta o separador pela primeira linha, fora de aspas', () => {
    expect(detectarSeparador('a;b;c\n1,2,3,4')).toBe(';')
    expect(detectarSeparador('a,b,c;d')).toBe(',')
    expect(detectarSeparador('"a;b;c",d')).toBe(',')
    expect(detectarSeparador('sem separador')).toBe(';')
  })
})

describe('lerCsvDeOfertas: aspas e formatos', () => {
  it('aceita o separador, aspas duplicadas e quebra de linha dentro de aspas', () => {
    const texto = `${CABECALHO}\n"Fita; adesiva ""forte""";"Embalagens, e mais";un;"1.234,50";7\n"Linha\ncom quebra";Papelaria;un;1;1\n`
    const linhas = linhasOk(texto)
    expect(linhas[0]).toMatchObject({
      numero: 2,
      ok: true,
      oferta: { nome: 'Fita; adesiva "forte"', categoria: 'Embalagens, e mais', precoCentavos: 123450, estoque: 7 },
    })
    // "Linha\ncom quebra": o espaço do meio vira um só e o número é a linha onde o registro começa.
    expect(linhas[1]).toMatchObject({ numero: 3, ok: true, oferta: { nome: 'Linha com quebra' } })
  })

  it('aceita preço 12,90, 12.90 e R$ 12,90', () => {
    const texto = `${CABECALHO}\nProduto A;Cat;un;12,90;1\nProduto B;Cat;un;12.90;1\nProduto C;Cat;un;R$ 12,90;1\n`
    expect(linhasOk(texto).map((l) => (l.ok ? l.oferta.precoCentavos : null))).toEqual([1290, 1290, 1290])
  })

  it('aceita CRLF, BOM, linhas em branco e cabeçalho com caixa e acento diferentes', () => {
    const texto = `﻿Nome;Categoria;Unidade;Preço;Estoque\r\n\r\nProduto A;Cat;un;1,00;2\r\n\r\n`
    expect(linhasOk(texto)).toHaveLength(1)
  })

  it('tokenizar não perde o último registro sem quebra de linha no fim', () => {
    const resultado = tokenizar('a;b\nc;d', ';')
    expect(resultado).toEqual({
      ok: true,
      registros: [
        { linha: 1, campos: ['a', 'b'] },
        { linha: 2, campos: ['c', 'd'] },
      ],
    })
  })

  it('aspas abertas e nunca fechadas é erro do arquivo, com a linha', () => {
    expect(erroDoArquivo(`${CABECALHO}\nProduto A;Cat;un;1,00;2\n"Produto B;Cat;un;1,00;2\n`)).toBe(
      'Linha 3: Aspas abertas e não fechadas.',
    )
  })
})

describe('lerCsvDeOfertas: linhas com erro', () => {
  it('marca cada linha ruim com o motivo e mantém as boas', () => {
    const texto = [
      CABECALHO,
      'Produto A;Cat;un;1,00;2',
      'AB;Cat;un;1,00;2', // nome curto
      'Produto C;Cat;un;abc;2', // preço inválido
      'Produto D;Cat;un;1,00;-3', // estoque negativo
      'Produto E;Cat;un;1,00;2,5', // estoque não inteiro
      'Produto F;;un;1,00;2', // categoria vazia
      'Produto G;Cat;un;1,00', // colunas a menos
      'Produto H;Cat;un;1,00;2;extra', // colunas a mais
    ].join('\n')
    const linhas = linhasOk(texto)
    expect(linhas.map((l) => l.ok)).toEqual([true, false, false, false, false, false, false, false])
    const erros = linhas.map((l) => (l.ok ? '' : l.erro))
    expect(erros[1]).toMatch(/nome deve ter de 3 a 120/)
    expect(erros[2]).toMatch(/Preço inválido/)
    expect(erros[3]).toMatch(/estoque/)
    expect(erros[4]).toMatch(/estoque/)
    expect(erros[5]).toMatch(/categoria/)
    expect(erros[6]).toBe('Esperadas 5 colunas, encontradas 4.')
    expect(erros[7]).toBe('Esperadas 5 colunas, encontradas 6.')
    // A numeração é a da linha no arquivo: cabeçalho é a 1, a primeira oferta é a 2.
    expect(linhas.map((l) => l.numero)).toEqual([2, 3, 4, 5, 6, 7, 8, 9])
  })

  it('recusa preço ambíguo ou negativo em vez de adivinhar', () => {
    const linhas = linhasOk(`${CABECALHO}\nProduto A;Cat;un;-1,00;1\nProduto B;Cat;un;0.500;1\n`)
    expect(linhas.every((l) => !l.ok)).toBe(true)
  })
})

describe('lerCsvDeOfertas: limites e arquivo inválido', () => {
  it('arquivo vazio ou só com espaços', () => {
    expect(erroDoArquivo('')).toBe('O arquivo está vazio.')
    expect(erroDoArquivo('  \n \r\n')).toBe('O arquivo está vazio.')
  })

  it('só o cabeçalho, sem ofertas', () => {
    expect(erroDoArquivo(`${CABECALHO}\n`)).toMatch(/só o cabeçalho/)
  })

  it('cabeçalho errado, faltando coluna ou fora de ordem', () => {
    expect(erroDoArquivo('produto;preco\nA;1\n')).toMatch(/Cabeçalho inválido/)
    expect(erroDoArquivo('nome;unidade;categoria;preco;estoque\nA;un;Cat;1;1\n')).toMatch(/Cabeçalho inválido/)
    expect(erroDoArquivo('Produto A;Cat;un;1,00;2\n')).toMatch(/Cabeçalho inválido/)
  })

  it('aceita exatamente 2.000 linhas e recusa 2.001', () => {
    const linha = (i: number) => `Produto ${i};Cat;un;1,00;1`
    const com = (n: number) => [CABECALHO, ...Array.from({ length: n }, (_, i) => linha(i))].join('\n')
    expect(linhasOk(com(LIMITE_LINHAS))).toHaveLength(LIMITE_LINHAS)
    expect(erroDoArquivo(com(LIMITE_LINHAS + 1))).toBe(`O arquivo tem ${LIMITE_LINHAS + 1} linhas; o máximo é ${LIMITE_LINHAS}.`)
  })

  it('o tamanho é conferido no arquivo como enviado: 1.000.000 bytes passa, 1.000.001 não', () => {
    expect(erroDeTamanho(LIMITE_BYTES)).toBeNull()
    expect(erroDeTamanho(LIMITE_BYTES + 1)).toBe('O arquivo passa de 1 MB.')
  })

  it('texto que só passa de 1 MB depois de decodificar (Windows-1252 → UTF-8) ainda é lido', () => {
    // 600 mil "á" ocupam 600 mil bytes em Windows-1252 e 1,2 milhão em UTF-8.
    const enviado = Uint8Array.from(Buffer.from(`${CABECALHO}\nCaneta ${'\u00e1'.repeat(600_000)};Cat;un;1;1\n`, 'latin1'))
    expect(erroDeTamanho(enviado.length)).toBeNull()
    const texto = decodificarCsv(enviado)
    expect(new TextEncoder().encode(texto).length).toBeGreaterThan(LIMITE_BYTES)
    // Lido sem erro de arquivo; o nome enorme é erro da linha, não do arquivo.
    expect(linhasOk(texto)[0]).toMatchObject({ ok: false, erro: expect.stringMatching(/nome deve ter de 3 a 120/) })
  })
})

describe('tokenizar: linhas em branco e numeração', () => {
  it('descarta linhas só com separadores (o Excel grava linhas em branco como ";;;;")', () => {
    const linhas = linhasOk(`${CABECALHO}\nProduto A;Cat;un;1,00;2\n;;;;\n ; ; ; ; \nProduto B;Cat;un;1,00;2\n;;;;\n`)
    expect(linhas.map((l) => l.numero)).toEqual([2, 5])
  })

  it('não descarta um registro que tem texto em algum campo', () => {
    expect(linhasOk(`${CABECALHO}\n;;;;x\n`)[0]).toMatchObject({ ok: false })
  })

  it('conta \r sozinho dentro de aspas como quebra de linha (e \r\n uma vez só)', () => {
    const texto = `${CABECALHO}\r"Linha\rcom\rquebra";Cat;un;1;1\rProduto B;;un;1;1\r\nProduto C;;un;1;1`
    expect(linhasOk(texto).map((l) => l.numero)).toEqual([2, 5, 6])
    const crlf = `${CABECALHO}\r\n"Linha\r\ncom quebra";Cat;un;1;1\r\nProduto B;;un;1;1`
    expect(linhasOk(crlf).map((l) => l.numero)).toEqual([2, 4])
  })
})

describe('decodificarCsv', () => {
  it('lê UTF-8', () => {
    expect(decodificarCsv(new TextEncoder().encode('Eletrônicos;Água'))).toBe('Eletrônicos;Água')
  })

  it('cai para Windows-1252 quando os bytes não são UTF-8 (CSV do Excel em português)', () => {
    const bytes = Uint8Array.from([0x45, 0x6c, 0x65, 0x74, 0x72, 0xf4, 0x6e, 0x69, 0x63, 0x6f, 0x73]) // "Eletrônicos"
    expect(decodificarCsv(bytes)).toBe('Eletrônicos')
  })
})

describe('public/exemplo-ofertas.csv (o arquivo que a tela de importação oferece para baixar)', () => {
  it('é lido sem nenhum erro e tem cerca de 15 ofertas', () => {
    const leitura = lerCsvDeOfertas(decodificarCsv(readFileSync('public/exemplo-ofertas.csv')))
    if (!leitura.ok) throw new Error(leitura.erro)
    expect(leitura.linhas).toHaveLength(15)
    expect(leitura.linhas.filter((l) => !l.ok)).toEqual([])
  })
})
