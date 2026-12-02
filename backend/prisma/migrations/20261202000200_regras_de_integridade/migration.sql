-- =============================================================================
-- CIMDP | Migration 2 - regras de integridade garantidas pelo próprio banco
--
-- O Prisma não escreve CHECK, restrição de exclusão nem trigger a partir do
-- schema.prisma. O caminho previsto pelo Prisma para isso é criar a migration
-- com "prisma migrate dev --create-only" e escrever o SQL nela, como aqui.
--
-- Mesmo que a API tenha um erro, o banco recusa dados que poderiam gerar uma
-- orientação de dose errada para o cliente.
-- =============================================================================

-- Necessária para a restrição de exclusão com igualdade em uuid/int
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ----------------------------------------------------------------- usuários
ALTER TABLE "tbl_001_usuarios"
    ADD CONSTRAINT "ck_usuarios_email_minusculo" CHECK ("email" = lower("email")),
    ADD CONSTRAINT "ck_usuarios_email_formato"   CHECK ("email" ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$');

-- ----------------------------------------------------------------- produtos
ALTER TABLE "tbl_003_produtos"
    ADD CONSTRAINT "ck_produtos_conteudo_positivo" CHECK ("conteudo_embalagem" > 0);

-- ----------------------------------------------------------------- regras de dosagem
ALTER TABLE "tbl_004_regras_dosagem"
    ADD CONSTRAINT "ck_regras_faixa_valida"   CHECK ("faixa_min" >= 0 AND "faixa_max" > "faixa_min"),
    ADD CONSTRAINT "ck_regras_dose_positiva"  CHECK ("dose_valor" > 0),
    ADD CONSTRAINT "ck_regras_vezes_por_dia"  CHECK ("vezes_por_dia" BETWEEN 1 AND 6),
    ADD CONSTRAINT "ck_regras_intervalo"      CHECK ("intervalo_dias" BETWEEN 1 AND 365),
    -- Toda regra precisa dizer de onde veio (bula, embalagem, tabela do fabricante)
    ADD CONSTRAINT "ck_regras_fonte_informada" CHECK (length(btrim("fonte")) >= 5),
    -- Para o mesmo produto e a mesma espécie, duas regras ativas não podem
    -- cobrir o mesmo peso/área. Senão o sistema não saberia qual dose usar.
    ADD CONSTRAINT "ex_regras_faixas_sem_sobreposicao" EXCLUDE USING gist (
        "produto_id" WITH =,
        "especie_id" WITH =,
        numrange("faixa_min", "faixa_max", '[)') WITH &&
    ) WHERE ("ativa");

-- Adubo só pode ter regra para cultura (horta) e ração/medicamento/suplemento
-- só para animal. Evita, por exemplo, cadastrar dose de adubo para cachorro.
CREATE FUNCTION "fn_regra_especie_compativel"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_categoria "categoria_produto";
    v_tipo      "tipo_especie";
BEGIN
    SELECT "categoria" INTO v_categoria FROM "tbl_003_produtos" WHERE "id" = NEW."produto_id";
    SELECT "tipo"      INTO v_tipo      FROM "tbl_002_especies" WHERE "id" = NEW."especie_id";

    IF (v_categoria = 'ADUBO') <> (v_tipo = 'CULTURA') THEN
        RAISE EXCEPTION 'Produto da categoria % não pode ter regra para espécie do tipo %', v_categoria, v_tipo
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "tg_regra_especie_compativel"
    BEFORE INSERT OR UPDATE OF "produto_id", "especie_id" ON "tbl_004_regras_dosagem"
    FOR EACH ROW EXECUTE FUNCTION "fn_regra_especie_compativel"();

-- ----------------------------------------------------------------- clientes (LGPD)
ALTER TABLE "tbl_005_clientes"
    -- Formato brasileiro: 55 + DDD + número (10 ou 11 dígitos)
    ADD CONSTRAINT "ck_clientes_whatsapp_formato" CHECK ("whatsapp" ~ '^55[0-9]{10,11}$'),
    -- Consentimento precisa ter data registrada (prova do aceite)
    ADD CONSTRAINT "ck_clientes_consentimento_com_data" CHECK (NOT "consentimento" OR "consentimento_em" IS NOT NULL);

-- Se o cliente retirar o consentimento, todos os lembretes pendentes dele
-- são cancelados na mesma hora, sem depender da aplicação lembrar disso.
CREATE FUNCTION "fn_cancelar_lembretes_sem_consentimento"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF OLD."consentimento" AND NOT NEW."consentimento" THEN
        UPDATE "tbl_007_lembretes"
           SET "status" = 'CANCELADO'
         WHERE "cliente_id" = NEW."id"
           AND "status" IN ('PENDENTE', 'FALHOU');
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "tg_cancelar_lembretes_sem_consentimento"
    AFTER UPDATE OF "consentimento" ON "tbl_005_clientes"
    FOR EACH ROW EXECUTE FUNCTION "fn_cancelar_lembretes_sem_consentimento"();

-- ----------------------------------------------------------------- cálculos
ALTER TABLE "tbl_006_calculos"
    ADD CONSTRAINT "ck_calculos_medida"     CHECK ("medida" > 0 AND "medida" <= 5000),
    ADD CONSTRAINT "ck_calculos_quantidade" CHECK ("quantidade" BETWEEN 1 AND 1000),
    ADD CONSTRAINT "ck_calculos_dose"       CHECK ("dose_por_aplicacao" > 0),
    ADD CONSTRAINT "ck_calculos_duracao"    CHECK ("duracao_dias" >= 0);

-- ----------------------------------------------------------------- lembretes
ALTER TABLE "tbl_007_lembretes"
    ADD CONSTRAINT "ck_lembretes_tentativas" CHECK ("tentativas" BETWEEN 0 AND 5),
    ADD CONSTRAINT "ck_lembretes_enviado_com_data" CHECK (("status" = 'ENVIADO') = ("enviado_em" IS NOT NULL));

-- Nenhum lembrete pode ser criado para quem não deu consentimento
CREATE FUNCTION "fn_lembrete_exige_consentimento"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM "tbl_005_clientes"
         WHERE "id" = NEW."cliente_id" AND "consentimento"
    ) THEN
        RAISE EXCEPTION 'Cliente sem consentimento para receber mensagens no WhatsApp'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "tg_lembrete_exige_consentimento"
    BEFORE INSERT ON "tbl_007_lembretes"
    FOR EACH ROW EXECUTE FUNCTION "fn_lembrete_exige_consentimento"();

-- Reserva os lembretes que já podem ser enviados, de forma atômica.
-- FOR UPDATE SKIP LOCKED: se duas instâncias da API rodarem o agendador ao
-- mesmo tempo, cada lembrete é pego por apenas uma -> nunca sai duplicado.
CREATE FUNCTION "fn_reservar_lembretes"(p_limite INTEGER)
RETURNS SETOF "tbl_007_lembretes"
LANGUAGE sql AS $$
    UPDATE "tbl_007_lembretes" l
       SET "status" = 'ENVIANDO'
     WHERE l."id" IN (
            SELECT "id" FROM "tbl_007_lembretes"
             WHERE "status" IN ('PENDENTE', 'FALHOU')
               AND "tentativas" < 5
               AND "enviar_em" <= now()
             ORDER BY "enviar_em"
             LIMIT p_limite
             FOR UPDATE SKIP LOCKED)
    RETURNING l.*;
$$;

-- ----------------------------------------------------------------- QR codes
ALTER TABLE "tbl_008_qrcodes"
    ADD CONSTRAINT "ck_qrcodes_codigo_formato" CHECK ("codigo" ~ '^[A-Za-z0-9_-]{4,16}$');
