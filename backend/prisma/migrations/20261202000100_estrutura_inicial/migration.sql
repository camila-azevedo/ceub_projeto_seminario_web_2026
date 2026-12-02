-- =============================================================================
-- CIMDP | Migration 1 - estrutura inicial (tabelas tbl_001 a tbl_008)
-- Gerada a partir de prisma/schema.prisma
-- =============================================================================

-- CreateEnum
CREATE TYPE "perfil_usuario" AS ENUM ('ADMIN', 'FUNCIONARIO');

-- CreateEnum
CREATE TYPE "tipo_especie" AS ENUM ('ANIMAL', 'CULTURA');

-- CreateEnum
CREATE TYPE "categoria_produto" AS ENUM ('RACAO', 'MEDICAMENTO', 'ADUBO', 'SUPLEMENTO');

-- CreateEnum
CREATE TYPE "unidade_dose" AS ENUM ('G', 'ML', 'COMPRIMIDO');

-- CreateEnum
CREATE TYPE "base_calculo" AS ENUM ('POR_UNIDADE_DE_MEDIDA', 'FIXA');

-- CreateEnum
CREATE TYPE "status_lembrete" AS ENUM ('PENDENTE', 'ENVIANDO', 'ENVIADO', 'FALHOU', 'CANCELADO');

-- CreateTable
CREATE TABLE "tbl_001_usuarios" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "email" VARCHAR(160) NOT NULL,
    "senha_hash" VARCHAR(72) NOT NULL,
    "perfil" "perfil_usuario" NOT NULL DEFAULT 'FUNCIONARIO',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_001_usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_002_especies" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(60) NOT NULL,
    "tipo" "tipo_especie" NOT NULL,

    CONSTRAINT "tbl_002_especies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_003_produtos" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(120) NOT NULL,
    "marca" VARCHAR(80) NOT NULL,
    "categoria" "categoria_produto" NOT NULL,
    "conteudo_embalagem" DECIMAL(10,2) NOT NULL,
    "unidade" "unidade_dose" NOT NULL,
    "descricao" VARCHAR(500),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_003_produtos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_004_regras_dosagem" (
    "id" UUID NOT NULL,
    "produto_id" UUID NOT NULL,
    "especie_id" INTEGER NOT NULL,
    "faixa_min" DECIMAL(8,2) NOT NULL,
    "faixa_max" DECIMAL(8,2) NOT NULL,
    "base_calculo" "base_calculo" NOT NULL,
    "dose_valor" DECIMAL(10,3) NOT NULL,
    "vezes_por_dia" SMALLINT NOT NULL DEFAULT 1,
    "intervalo_dias" SMALLINT NOT NULL DEFAULT 1,
    "fonte" VARCHAR(200) NOT NULL,
    "validado_por_id" UUID NOT NULL,
    "validado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ativa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tbl_004_regras_dosagem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_005_clientes" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(80) NOT NULL,
    "whatsapp" VARCHAR(13) NOT NULL,
    "consentimento" BOOLEAN NOT NULL DEFAULT false,
    "consentimento_em" TIMESTAMPTZ(3),
    "token_descadastro" UUID NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_005_clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_006_calculos" (
    "id" UUID NOT NULL,
    "produto_id" UUID NOT NULL,
    "especie_id" INTEGER NOT NULL,
    "regra_id" UUID NOT NULL,
    "cliente_id" UUID,
    "qrcode_id" UUID,
    "medida" DECIMAL(8,2) NOT NULL,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "dose_por_aplicacao" DECIMAL(10,3) NOT NULL,
    "unidade" "unidade_dose" NOT NULL,
    "vezes_por_dia" SMALLINT NOT NULL,
    "intervalo_dias" SMALLINT NOT NULL,
    "duracao_dias" INTEGER NOT NULL,
    "data_termino" DATE NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_006_calculos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_007_lembretes" (
    "id" UUID NOT NULL,
    "calculo_id" UUID NOT NULL,
    "cliente_id" UUID NOT NULL,
    "enviar_em" TIMESTAMPTZ(3) NOT NULL,
    "status" "status_lembrete" NOT NULL DEFAULT 'PENDENTE',
    "tentativas" SMALLINT NOT NULL DEFAULT 0,
    "ultimo_erro" VARCHAR(300),
    "enviado_em" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_007_lembretes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tbl_008_qrcodes" (
    "id" UUID NOT NULL,
    "codigo" VARCHAR(16) NOT NULL,
    "descricao" VARCHAR(120) NOT NULL,
    "produto_id" UUID,
    "leituras" INTEGER NOT NULL DEFAULT 0,
    "ultima_leitura" TIMESTAMPTZ(3),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tbl_008_qrcodes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tbl_001_usuarios_email_key" ON "tbl_001_usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_002_especies_nome_key" ON "tbl_002_especies"("nome");

-- CreateIndex
CREATE INDEX "tbl_003_produtos_categoria_ativo_idx" ON "tbl_003_produtos"("categoria", "ativo");

-- CreateIndex
CREATE INDEX "tbl_004_regras_dosagem_produto_id_especie_id_idx" ON "tbl_004_regras_dosagem"("produto_id", "especie_id");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_005_clientes_whatsapp_key" ON "tbl_005_clientes"("whatsapp");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_005_clientes_token_descadastro_key" ON "tbl_005_clientes"("token_descadastro");

-- CreateIndex
CREATE INDEX "tbl_006_calculos_produto_id_criado_em_idx" ON "tbl_006_calculos"("produto_id", "criado_em");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_007_lembretes_calculo_id_key" ON "tbl_007_lembretes"("calculo_id");

-- CreateIndex
CREATE INDEX "tbl_007_lembretes_status_enviar_em_idx" ON "tbl_007_lembretes"("status", "enviar_em");

-- CreateIndex
CREATE UNIQUE INDEX "tbl_008_qrcodes_codigo_key" ON "tbl_008_qrcodes"("codigo");

-- AddForeignKey
ALTER TABLE "tbl_004_regras_dosagem" ADD CONSTRAINT "tbl_004_regras_dosagem_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "tbl_003_produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_004_regras_dosagem" ADD CONSTRAINT "tbl_004_regras_dosagem_especie_id_fkey" FOREIGN KEY ("especie_id") REFERENCES "tbl_002_especies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_004_regras_dosagem" ADD CONSTRAINT "tbl_004_regras_dosagem_validado_por_id_fkey" FOREIGN KEY ("validado_por_id") REFERENCES "tbl_001_usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_006_calculos" ADD CONSTRAINT "tbl_006_calculos_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "tbl_003_produtos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_006_calculos" ADD CONSTRAINT "tbl_006_calculos_especie_id_fkey" FOREIGN KEY ("especie_id") REFERENCES "tbl_002_especies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_006_calculos" ADD CONSTRAINT "tbl_006_calculos_regra_id_fkey" FOREIGN KEY ("regra_id") REFERENCES "tbl_004_regras_dosagem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_006_calculos" ADD CONSTRAINT "tbl_006_calculos_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "tbl_005_clientes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_006_calculos" ADD CONSTRAINT "tbl_006_calculos_qrcode_id_fkey" FOREIGN KEY ("qrcode_id") REFERENCES "tbl_008_qrcodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_007_lembretes" ADD CONSTRAINT "tbl_007_lembretes_calculo_id_fkey" FOREIGN KEY ("calculo_id") REFERENCES "tbl_006_calculos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_007_lembretes" ADD CONSTRAINT "tbl_007_lembretes_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "tbl_005_clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tbl_008_qrcodes" ADD CONSTRAINT "tbl_008_qrcodes_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "tbl_003_produtos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
