-- 0001: esquema inicial do comparador (fornecedores, usuários de demonstração, ofertas e favoritos).
-- Preço sempre em centavos inteiros. Datas em texto ISO 8601 (UTC).

CREATE TABLE fornecedores (
  id        INTEGER PRIMARY KEY,
  nome      TEXT    NOT NULL CHECK (length(trim(nome)) > 0),
  cidade    TEXT    NOT NULL,
  uf        TEXT    NOT NULL CHECK (length(uf) = 2 AND uf = upper(uf)),
  whatsapp  TEXT    NOT NULL CHECK (whatsapp NOT GLOB '*[^0-9]*' AND length(whatsapp) BETWEEN 12 AND 13)
);

CREATE TABLE usuarios (
  id             INTEGER PRIMARY KEY,
  nome           TEXT    NOT NULL CHECK (length(trim(nome)) > 0),
  papel          TEXT    NOT NULL CHECK (papel IN ('comprador', 'fornecedor')),
  fornecedor_id  INTEGER REFERENCES fornecedores (id) ON DELETE CASCADE,
  CHECK (
    (papel = 'comprador'  AND fornecedor_id IS NULL) OR
    (papel = 'fornecedor' AND fornecedor_id IS NOT NULL)
  )
);

CREATE TABLE ofertas (
  id              INTEGER PRIMARY KEY,
  fornecedor_id   INTEGER NOT NULL REFERENCES fornecedores (id) ON DELETE CASCADE,
  nome            TEXT    NOT NULL CHECK (length(trim(nome)) > 0),
  categoria       TEXT    NOT NULL,
  unidade         TEXT    NOT NULL,
  preco_centavos  INTEGER NOT NULL CHECK (typeof(preco_centavos) = 'integer' AND preco_centavos >= 0),
  estoque         INTEGER NOT NULL CHECK (typeof(estoque) = 'integer' AND estoque >= 0),
  criado_em       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  atualizado_em   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX ofertas_por_fornecedor ON ofertas (fornecedor_id);
CREATE INDEX ofertas_por_categoria  ON ofertas (categoria);

CREATE TABLE favoritos (
  usuario_id  INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  oferta_id   INTEGER NOT NULL REFERENCES ofertas (id)  ON DELETE CASCADE,
  criado_em   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (usuario_id, oferta_id)
);

CREATE INDEX favoritos_por_oferta ON favoritos (oferta_id);
