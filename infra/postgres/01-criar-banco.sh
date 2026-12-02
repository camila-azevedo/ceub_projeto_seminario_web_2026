#!/bin/bash
# -----------------------------------------------------------------------------
# CIMDP - criação do banco e dos usuários (roda só na 1ª vez que o container sobe)
#
#   cimdp_owner -> dono do banco; usado SOMENTE pelas migrations do Prisma
#   cimdp_app   -> usado pela API; só lê e grava dados (menor privilégio)
# -----------------------------------------------------------------------------
set -euo pipefail

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<-SQL
  -- CREATEDB só porque o "prisma migrate dev" cria um banco temporário (shadow)
  -- para comparar o schema. Em produção o dono não precisa dessa permissão.
  CREATE ROLE cimdp_owner LOGIN CREATEDB PASSWORD '${DB_OWNER_PASSWORD}';
  CREATE ROLE cimdp_app   LOGIN PASSWORD '${DB_APP_PASSWORD}';
  CREATE DATABASE cimdp OWNER cimdp_owner;
  REVOKE ALL ON DATABASE cimdp FROM PUBLIC;
  GRANT CONNECT, TEMPORARY ON DATABASE cimdp TO cimdp_owner, cimdp_app;
SQL

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname cimdp <<-SQL
  REVOKE ALL ON SCHEMA public FROM PUBLIC;
  ALTER SCHEMA public OWNER TO cimdp_owner;
  GRANT USAGE ON SCHEMA public TO cimdp_app;
  ALTER DEFAULT PRIVILEGES FOR ROLE cimdp_owner IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO cimdp_app;
  ALTER DEFAULT PRIVILEGES FOR ROLE cimdp_owner IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO cimdp_app;
  ALTER DEFAULT PRIVILEGES FOR ROLE cimdp_owner IN SCHEMA public
    GRANT EXECUTE ON FUNCTIONS TO cimdp_app;
SQL
echo ">> Banco cimdp criado"
