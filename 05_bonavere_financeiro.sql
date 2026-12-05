
-- ==============================================
-- GESTOR BCA - MODULO BONAVERE
-- 05_bonavere_financeiro.sql
--
-- Estrutura financeira exclusiva do Master.
-- Requer as tabelas e funcoes criadas
-- nas etapas anteriores.
--
-- Execute apenas uma vez.
-- ==============================================

BEGIN;

-- ==============================================
-- 1. VALORES ATUAIS DOS TIPOS DE ATIVIDADE
-- ==============================================

CREATE TABLE public.bonavere_precos (
  tipo_id uuid PRIMARY KEY
    REFERENCES public.bonavere_tipos(id),

  valor_atual numeric(12,2) NOT NULL
    CHECK (valor_atual >= 0),

  atualizado_em timestamptz
    NOT NULL DEFAULT now(),

  atualizado_por uuid
    REFERENCES auth.users(id)
);

-- ==============================================
-- 2. LANCAMENTOS FINANCEIROS
--
-- Cada registro guarda uma fotografia do
-- valor da atividade no momento do lancamento.
--
-- O ciclo permite conclusoes posteriores
-- do mesmo processo sem apagar as anteriores.
-- ==============================================

CREATE TABLE public.bonavere_lancamentos (
  id uuid PRIMARY KEY
    DEFAULT gen_random_uuid(),

  processo_id uuid NOT NULL
    REFERENCES public.bonavere_processos(id),

  ciclo integer NOT NULL DEFAULT 1
    CHECK (ciclo > 0),

  responsavel_id uuid NOT NULL
    REFERENCES public.bonavere_responsaveis(id),

  tipo_id uuid NOT NULL
    REFERENCES public.bonavere_tipos(id),

  valor_registrado numeric(12,2) NOT NULL
    CHECK (valor_registrado >= 0),

  data_conclusao date NOT NULL,

  competencia date NOT NULL,

  mes_fechamento date NOT NULL,

  -- Nulo significa que nao foi registrado
  -- pagamento efetivo.
  pago_em date,

  observacao_financeira text,

  criado_em timestamptz
    NOT NULL DEFAULT now(),

  criado_por uuid
    REFERENCES auth.users(id),

  atualizado_em timestamptz
    NOT NULL DEFAULT now(),

  atualizado_por uuid
    REFERENCES auth.users(id),

  CONSTRAINT bonavere_lancamento_ciclo_unico
    UNIQUE (processo_id, ciclo),

  CONSTRAINT bonavere_fechamento_primeiro_dia
    CHECK (
      EXTRACT(DAY FROM mes_fechamento) = 1
    )
);

CREATE INDEX idx_bonavere_fin_competencia
  ON public.bonavere_lancamentos(competencia);

CREATE INDEX idx_bonavere_fin_fechamento
  ON public.bonavere_lancamentos(
    mes_fechamento,
    responsavel_id
  );

CREATE INDEX idx_bonavere_fin_pagamento
  ON public.bonavere_lancamentos(pago_em);

-- ==============================================
-- 3. HISTORICO FINANCEIRO SEPARADO
-- ==============================================

CREATE TABLE public.bonavere_historico_financeiro (
  id bigint GENERATED ALWAYS
    AS IDENTITY PRIMARY KEY,

  tabela text NOT NULL,

  acao text NOT NULL,

  registro_id uuid NOT NULL,

  antes jsonb,

  depois jsonb,

  usuario uuid
    REFERENCES auth.users(id),

  registrado_em timestamptz
    NOT NULL DEFAULT now()
);

CREATE INDEX idx_bonavere_hist_fin_registro
  ON public.bonavere_historico_financeiro(
    tabela,
    registro_id
  );

-- ==============================================
-- 4. PREPARAR PRECO E LANCAMENTO
-- ==============================================

CREATE FUNCTION private.bonavere_fin_preparar()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

  IF TG_TABLE_NAME = 'bonavere_precos' THEN

    NEW.atualizado_em := now();
    NEW.atualizado_por := auth.uid();

  ELSIF TG_TABLE_NAME = 'bonavere_lancamentos' THEN

    IF TG_OP = 'INSERT' THEN
      NEW.criado_em := now();
      NEW.criado_por := auth.uid();

      -- O fechamento assume inicialmente
      -- o mesmo mes da competencia.
      IF NEW.mes_fechamento IS NULL THEN
        NEW.mes_fechamento :=
          date_trunc(
            'month',
            NEW.competencia::timestamp
          )::date;
      END IF;

    ELSE
      -- Preserva quem criou o lancamento.
      NEW.criado_em := OLD.criado_em;
      NEW.criado_por := OLD.criado_por;
    END IF;

    NEW.atualizado_em := now();
    NEW.atualizado_por := auth.uid();

  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL
ON FUNCTION private.bonavere_fin_preparar()
FROM PUBLIC;

CREATE TRIGGER trg_fin_preparar_precos
BEFORE INSERT OR UPDATE
ON public.bonavere_precos
FOR EACH ROW
EXECUTE FUNCTION private.bonavere_fin_preparar();

CREATE TRIGGER trg_fin_preparar_lancamentos
BEFORE INSERT OR UPDATE
ON public.bonavere_lancamentos
FOR EACH ROW
EXECUTE FUNCTION private.bonavere_fin_preparar();

-- ==============================================
-- 5. AUDITORIA FINANCEIRA
-- ==============================================

CREATE FUNCTION private.bonavere_fin_auditar()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

  INSERT INTO public.bonavere_historico_financeiro (
    tabela,
    acao,
    registro_id,
    antes,
    depois,
    usuario
  )
  VALUES (
    TG_TABLE_NAME,
    TG_OP,

    CASE
      WHEN TG_TABLE_NAME = 'bonavere_precos'
      THEN NEW.tipo_id
      ELSE NEW.id
    END,

    CASE
      WHEN TG_OP = 'UPDATE'
      THEN to_jsonb(OLD)
      ELSE NULL
    END,

    to_jsonb(NEW),
    auth.uid()
  );

  RETURN NEW;
END;
$$;

REVOKE ALL
ON FUNCTION private.bonavere_fin_auditar()
FROM PUBLIC;

CREATE TRIGGER trg_fin_auditar_precos
AFTER INSERT OR UPDATE
ON public.bonavere_precos
FOR EACH ROW
EXECUTE FUNCTION private.bonavere_fin_auditar();

CREATE TRIGGER trg_fin_auditar_lancamentos
AFTER INSERT OR UPDATE
ON public.bonavere_lancamentos
FOR EACH ROW
EXECUTE FUNCTION private.bonavere_fin_auditar();

-- ==============================================
-- 6. IMPEDIR EXCLUSOES
-- ==============================================

CREATE FUNCTION private.bonavere_fin_bloquear_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION
    'Exclusao financeira nao permitida.';
END;
$$;

REVOKE ALL
ON FUNCTION private.bonavere_fin_bloquear_delete()
FROM PUBLIC;

CREATE TRIGGER trg_fin_sem_delete_precos
BEFORE DELETE
ON public.bonavere_precos
FOR EACH ROW
EXECUTE FUNCTION private.bonavere_fin_bloquear_delete();

CREATE TRIGGER trg_fin_sem_delete_lancamentos
BEFORE DELETE
ON public.bonavere_lancamentos
FOR EACH ROW
EXECUTE FUNCTION private.bonavere_fin_bloquear_delete();

CREATE TRIGGER trg_fin_sem_delete_historico
BEFORE DELETE
ON public.bonavere_historico_financeiro
FOR EACH ROW
EXECUTE FUNCTION private.bonavere_fin_bloquear_delete();

-- ==============================================
-- 7. HABILITAR ROW LEVEL SECURITY
-- ==============================================

ALTER TABLE public.bonavere_precos
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bonavere_lancamentos
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.bonavere_historico_financeiro
  ENABLE ROW LEVEL SECURITY;

-- Retira acessos diretos anteriores.
REVOKE ALL
ON public.bonavere_precos
FROM PUBLIC, anon, authenticated;

REVOKE ALL
ON public.bonavere_lancamentos
FROM PUBLIC, anon, authenticated;

REVOKE ALL
ON public.bonavere_historico_financeiro
FROM PUBLIC, anon, authenticated;

-- Usuarios autenticados podem solicitar
-- operacoes, mas somente o Master passara
-- pelas politicas abaixo.
GRANT SELECT, INSERT, UPDATE
ON public.bonavere_precos
TO authenticated;

GRANT SELECT, INSERT, UPDATE
ON public.bonavere_lancamentos
TO authenticated;

-- Historico somente para consulta.
GRANT SELECT
ON public.bonavere_historico_financeiro
TO authenticated;

-- ==============================================
-- 8. POLITICAS DOS PRECOS
-- ==============================================

CREATE POLICY "fin precos consultar master"
ON public.bonavere_precos
FOR SELECT TO authenticated
USING (
  (SELECT private.eh_master())
);

CREATE POLICY "fin precos inserir master"
ON public.bonavere_precos
FOR INSERT TO authenticated
WITH CHECK (
  (SELECT private.eh_master())
);

CREATE POLICY "fin precos alterar master"
ON public.bonavere_precos
FOR UPDATE TO authenticated
USING (
  (SELECT private.eh_master())
)
WITH CHECK (
  (SELECT private.eh_master())
);

-- ==============================================
-- 9. POLITICAS DOS LANCAMENTOS
-- ==============================================

CREATE POLICY "fin lancamentos consultar master"
ON public.bonavere_lancamentos
FOR SELECT TO authenticated
USING (
  (SELECT private.eh_master())
);

CREATE POLICY "fin lancamentos inserir master"
ON public.bonavere_lancamentos
FOR INSERT TO authenticated
WITH CHECK (
  (SELECT private.eh_master())
);

CREATE POLICY "fin lancamentos alterar master"
ON public.bonavere_lancamentos
FOR UPDATE TO authenticated
USING (
  (SELECT private.eh_master())
)
WITH CHECK (
  (SELECT private.eh_master())
);

-- ==============================================
-- 10. POLITICA DO HISTORICO FINANCEIRO
-- ==============================================

CREATE POLICY "fin historico consultar master"
ON public.bonavere_historico_financeiro
FOR SELECT TO authenticated
USING (
  (SELECT private.eh_master())
);

COMMIT;
