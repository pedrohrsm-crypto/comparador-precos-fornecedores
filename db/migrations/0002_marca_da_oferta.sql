-- 0002: marca da oferta (frente marca, issue #15; decisão #14).
-- Nula: o fornecedor pode não informar, e as linhas que já existem ficam sem marca. Quem lê tolera o
-- schema antigo (sem a coluna): `src/lib/ofertas/linha.ts`.
-- Sem índice: a única consulta pela coluna é a lista de marcas distintas (dicionário da comparação),
-- que percorre a tabela de qualquer jeito.

ALTER TABLE ofertas ADD COLUMN marca TEXT CHECK (marca IS NULL OR length(trim(marca)) BETWEEN 1 AND 60);
