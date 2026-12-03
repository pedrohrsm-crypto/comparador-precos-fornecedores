// Apaga o banco local, aplica as migrations e semeia os dados fictícios. Idempotente.
// Uso: npm run db:reset   (respeita DATABASE_PATH; padrão data/app.db)
import { rmSync } from 'node:fs'
import { caminhoDoBanco, diretorioMigrations } from '../src/lib/db/caminho.ts'
import { abrirBanco, prepararBanco } from '../src/lib/db/migrar.ts'

const caminho = caminhoDoBanco()
if (caminho === ':memory:') {
  console.error('db:reset precisa de um arquivo; DATABASE_PATH=:memory: não faz sentido aqui.')
  process.exit(1)
}

for (const sufixo of ['', '-wal', '-shm', '-journal']) rmSync(caminho + sufixo, { force: true })

const db = abrirBanco(caminho)
try {
  const { migrou, semeou } = prepararBanco(db, diretorioMigrations())
  const totais = db
    .prepare(
      `SELECT (SELECT count(*) FROM fornecedores) AS fornecedores,
              (SELECT count(*) FROM usuarios)     AS usuarios,
              (SELECT count(*) FROM ofertas)      AS ofertas`,
    )
    .get()
  console.log(`Banco recriado em ${caminho}`)
  console.log('Se o `npm run dev` estava rodando, reinicie-o: ele mantém aberto o arquivo antigo.')
  console.log(`Migrations aplicadas: ${migrou.join(', ') || 'nenhuma'}`)
  console.log(
    `Seed: ${semeou ? 'sim' : 'não'} — ${totais?.fornecedores} fornecedores, ${totais?.usuarios} usuários, ${totais?.ofertas} ofertas`,
  )
} finally {
  db.close()
}
