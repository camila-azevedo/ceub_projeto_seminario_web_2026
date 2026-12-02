# CIMDP — Calculadora Inteligente de Manejo e Dosagem Preditiva

Sistema web para agropecuárias de pequeno porte. O cliente lê um **QR Code** no balcão, informa o peso do animal (ou a área da horta) e recebe a **dose certa** de ração, medicamento, suplemento ou adubo, além de **quanto tempo a embalagem dura**. Se quiser, recebe um **lembrete no WhatsApp** alguns dias antes de o produto acabar.

> Projeto construído para fins didáticos, aplicado na disciplina de Desenvolvimento Web (CEUB). A aplicação está disponível e hospedada em https://cimdp-dw-site.onrender.com/.
> **Produtos, marcas e doses do seed são fictícios.** Não use como orientação real.

## Stack (orientações do professor)

| Camada | Tecnologia |
|---|---|
| Back-end | **NestJS 11** (TypeScript), API REST documentada no **Swagger** |
| ORM e migrations | **Prisma 7** |
| Banco | **PostgreSQL 16**, tabelas no padrão **`tbl_001_nome`** |
| Autenticação | **JWT** no cabeçalho `Authorization` + perfis (ADMIN e FUNCIONARIO) |
| Front-end | **React 19 + Vite + Tailwind CSS 4**, **PWA**, mobile e acessível |
| Testes | Jest (mock e fake), testes de integração com banco real, Vitest, **Cypress**; meta de **80%** de cobertura |

## Estrutura do repositório

```
cimdp/
├── docker-compose.yml          PostgreSQL para desenvolvimento
├── .env.example                modelo das variáveis (o .env não vai para o Git)
├── infra/postgres/             cria o banco e os usuários cimdp_owner / cimdp_app
├── .github/workflows/ci.yml    roda todos os testes a cada push
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       modelo de dados (tbl_001 a tbl_008)
│   │   ├── migrations/         1) tabelas  2) regras de integridade
│   │   └── seed.ts             dados fictícios
│   ├── src/                    módulos NestJS (auth, calculos, lembretes...)
│   └── test/                   testes de integração e fakes
└── frontend/
    ├── src/paginas/            calculadora, QR, descadastro e painel da loja
    └── cypress/e2e/            testes no navegador
```

## Como rodar

Pré-requisitos: **Node.js 22**, **Docker Desktop** e **Git**.

```bash
# 1. Banco
cp .env.example .env              # troque as senhas
docker compose up -d

# 2. API
cd backend
cp ../.env .env                   # mesmas variáveis
npm install
npx prisma generate
npx prisma migrate deploy         # cria as tabelas (usa cimdp_owner)
npx prisma db seed                # dados fictícios
npm run start:dev                 # http://localhost:3000/api
                                  # Swagger: http://localhost:3000/api/docs

# 3. Front-end (outro terminal)
cd frontend
npm install
npm run dev                       # http://localhost:5173
```

### Usuários de teste (senha `Senha@123`)

| E-mail | Perfil |
|---|---|
| dona@cimdp.app | ADMIN: tudo, inclusive disparar lembretes |
| balcao@cimdp.app | FUNCIONARIO: produtos, doses, QR Codes e relatórios |

QR Codes de teste: <http://localhost:5173/q/BALCAO01> (todos os produtos) e <http://localhost:5173/q/RACAOCAO> (abre direto na ração para cães).

### Roteiro de demonstração

1. Abra `/q/RACAOCAO` no celular (ou com o DevTools em modo celular), escolha **Cão**, peso **15** e calcule.
2. Peça o lembrete no WhatsApp, marcando a autorização.
3. Entre no painel como `dona@cimdp.app`, vá em **Lembretes** e clique em **Enviar os vencidos agora**. A mensagem da cliente de exemplo aparece no **WhatsApp simulado**.
4. Em **Produtos e doses**, tente cadastrar uma dose de 20 a 30 kg para a ração de cão: o **banco** recusa, porque a faixa se sobrepõe a outra.
5. Mostre o Swagger em `/api/docs`.

## Publicar na internet (para apresentar sem levar computador)

Usa dois serviços gratuitos: **Neon** (banco PostgreSQL) e **Render** (API e site).

1. **Neon** (neon.com): crie uma conta e um projeto. Em *Connect*, **desligue "Connection pooling"** e copie a connection string.
2. **Render** (render.com): entre com a conta do GitHub, clique em *New > Blueprint* e escolha o repositório. O arquivo `render.yaml` cria a API (`cimdp-api`) e o site (`cimdp-site`).
3. Preencha as variáveis que o Render pedir:
   - `DATABASE_URL` e `DATABASE_URL_MIGRATIONS`: a connection string do Neon (a mesma nas duas)
   - `FRONTEND_URL` e `CORS_ORIGINS`: o endereço do site, ex.: `https://cimdp-site.onrender.com`
   - `VITE_API_URL`: o endereço da API com `/api`, ex.: `https://cimdp-api.onrender.com/api`
4. Espere os dois ficarem *Live*. A API já cria as tabelas e carrega os dados fictícios.

A API gratuita "dorme" depois de 15 minutos sem uso e leva cerca de 1 minuto para acordar. **Abra o site uns 5 minutos antes de apresentar.**

## Testes

```bash
# Back-end (precisa do banco; usa o banco separado cimdp_test, que é apagado a cada execução)
cd backend
cp .env.test.example .env.test    # ajuste a senha
psql -U postgres -c "CREATE DATABASE cimdp_test OWNER cimdp_owner"
psql -U postgres -c "GRANT CONNECT ON DATABASE cimdp_test TO cimdp_app"
npm run test:cov                  # unitários + integração, com cobertura

# Front-end
cd frontend
npm run test:cov                  # Vitest, com cobertura

# Cypress (com API e front rodando e o seed carregado)
npm run cypress:open
```

| Técnica | Onde |
|---|---|
| **Mock** (`jest.fn`, `vi.fn`) | WhatsApp e banco em `lembretes.service.spec.ts`; `fetch` em `mensageiro-whatsapp-cloud.spec.ts` e nos testes do front |
| **Fake** (implementação em memória) | `test/fakes/calculos-repositorio.fake.ts`, usado em `calculos.service.spec.ts` |
| **Integração com banco real** | `test/api.e2e-spec.ts`: sobe a API inteira contra o PostgreSQL |
| **Ponta a ponta no navegador** | `frontend/cypress/e2e/` |

## Segurança (OWASP)

| Item | Como foi feito |
|---|---|
| SQL Injection | Prisma usa consultas parametrizadas; `$queryRaw` só com template seguro |
| XSS | React escapa todo texto; cabeçalho **CSP** via Helmet |
| CSRF | O JWT vai no cabeçalho `Authorization`, nunca em cookie; o navegador não o envia sozinho |
| CORS | Só o endereço do front (`CORS_ORIGINS`) pode chamar a API |
| Validação de entrada | `ValidationPipe` rejeita campos desconhecidos e tipos errados; CHECK no banco |
| Senhas | Hash **bcrypt**; mensagem de login genérica; tempo de resposta igual para e-mail inexistente |
| Força bruta | Rate limit: 5 logins/min, 20 cálculos/min, 100 requisições/min por IP |
| Segredos | `.env` fora do Git; token do WhatsApp e `JWT_SECRET` só em variável de ambiente |
| Menor privilégio | A API usa `cimdp_app` (só lê e grava); migrations usam `cimdp_owner` |
| LGPD | Consentimento explícito com data; link de descadastro em toda mensagem; telefone mascarado nos logs |
| Erros | Detalhes do banco ficam só no log; o cliente recebe mensagem clara |

## WhatsApp

Sem `WHATSAPP_TOKEN` no `.env`, a API usa o **WhatsApp simulado**: as mensagens aparecem no painel em **Lembretes**. Com as credenciais da WhatsApp Cloud API (Meta) e um template aprovado chamado `lembrete_recompra`, as mensagens são enviadas de verdade.

## Criando novas migrations

```bash
# Altere o schema.prisma e gere a migration
npx prisma migrate dev --name descricao_da_mudanca

# Para CHECK, trigger ou função (que o Prisma não escreve sozinho):
npx prisma migrate dev --create-only --name minha_regra
# edite o migration.sql gerado e depois:
npx prisma migrate dev
```

Uma migration já aplicada **nunca é editada**: qualquer mudança vira um arquivo novo.
