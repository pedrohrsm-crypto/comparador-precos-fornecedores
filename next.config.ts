import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // As migrations SQL são lidas do disco na primeira abertura do banco (auto-inicialização);
  // sem isto, o rastreamento de arquivos do build não as leva para a função da Vercel.
  outputFileTracingIncludes: {
    '/**': ['./db/migrations/**/*.sql'],
  },
}

export default nextConfig
