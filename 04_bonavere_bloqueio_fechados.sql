
-- ================================================
-- GESTOR BCA
-- PROTECAO DOS PROCESSOS ENCERRADOS
-- ================================================

BEGIN;

CREATE OR REPLACE FUNCTION
private.bonavere_proteger_encerrados()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

  -- Se o processo ja estiver encerrado,
  -- somente o campo status pode ser alterado.

  IF OLD.status IN (
    'concluida',
    'nada_a_fazer'
  ) THEN

    IF
      (to_jsonb(NEW) - 'status')
      IS DISTINCT FROM
      (to_jsonb(OLD) - 'status')
    THEN

      RAISE EXCEPTION
        'Processo encerrado. Reabra o processo antes de alterar seus dados.';

    END IF;

  END IF;

  RETURN NEW;

END;
$$;

REVOKE ALL
ON FUNCTION private.bonavere_proteger_encerrados()
FROM PUBLIC;

-- Impede criacao duplicada do gatilho.
DROP TRIGGER IF EXISTS
trg_bonavere_bloquear_edicao_fechados
ON public.bonavere_processos;

CREATE TRIGGER
trg_bonavere_bloquear_edicao_fechados

BEFORE UPDATE
ON public.bonavere_processos

FOR EACH ROW

EXECUTE FUNCTION
private.bonavere_proteger_encerrados();

COMMIT;
