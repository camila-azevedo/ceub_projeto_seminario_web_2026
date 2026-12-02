// Configuração do Prisma CLI (Prisma 7).
// As migrations rodam com o usuário DONO do banco (pode criar tabelas).
// A aplicação usa outro usuário, com menos permissões (ver src/prisma).
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL_MIGRATIONS'),
  },
});
