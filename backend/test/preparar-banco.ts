/**
 * Antes dos testes de integração: recria o banco de TESTE do zero, aplica as
 * mesmas migrations de produção e carrega o seed. Assim todo teste parte de
 * um estado conhecido. Usa o usuário dono (cimdp_owner).
 */
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { config } from 'dotenv';
import { Client } from 'pg';

export default async function prepararBanco() {
  config({ path: '.env.test', override: true });
  const url = process.env.DATABASE_URL_MIGRATIONS!;
  if (!/cimdp_test/.test(url)) throw new Error('Por segurança, os testes só rodam num banco com "cimdp_test" no nome');

  const db = new Client({ connectionString: url });
  await db.connect();
  await db.query(`DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;
    GRANT USAGE ON SCHEMA public TO cimdp_app;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO cimdp_app;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO cimdp_app;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO cimdp_app;`);

  const pasta = join(__dirname, '..', 'prisma', 'migrations');
  for (const migration of readdirSync(pasta).filter((n) => /^\d+_/.test(n)).sort()) {
    await db.query(readFileSync(join(pasta, migration, 'migration.sql'), 'utf8'));
  }
  await db.end();

  execSync('npx tsx prisma/seed.ts', { stdio: 'ignore', env: { ...process.env } });
}
