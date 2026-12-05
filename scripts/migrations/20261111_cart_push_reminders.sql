BEGIN;

ALTER TABLE public.push_subscriptions
  ADD COLUMN IF NOT EXISTS endpoint text;

UPDATE public.push_subscriptions
SET endpoint = subscription->>'endpoint'
WHERE endpoint IS NULL
  AND subscription->>'endpoint' IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS push_subscriptions_endpoint_key
  ON public.push_subscriptions (endpoint);

ALTER TABLE public.push_subscriptions
  DROP CONSTRAINT IF EXISTS push_subscriptions_user_id_key;
DROP INDEX IF EXISTS public.push_subscriptions_user_id_key;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
DROP POLICY IF EXISTS "Cualquiera puede actualizar su suscripción"
  ON public.push_subscriptions;
DROP POLICY IF EXISTS "Cualquiera puede suscribirse"
  ON public.push_subscriptions;
DROP POLICY IF EXISTS "Usuario actualiza su propia suscripción"
  ON public.push_subscriptions;
DROP POLICY IF EXISTS "Usuario guarda su propia suscripción"
  ON public.push_subscriptions;
DROP POLICY IF EXISTS "Usuario ve su propia suscripción"
  ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users manage their own push subscriptions"
  ON public.push_subscriptions;
CREATE POLICY "Users manage their own push subscriptions"
  ON public.push_subscriptions FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE TABLE IF NOT EXISTS public.cart_push_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint text NOT NULL,
  shop_key text NOT NULL,
  item_count integer NOT NULL CHECK (item_count > 0),
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  reminder_1_sent_at timestamptz,
  reminder_24_sent_at timestamptz,
  processing_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cart_push_reminders_endpoint_shop_key_key
    UNIQUE (endpoint, shop_key)
);

CREATE INDEX IF NOT EXISTS cart_push_reminders_due_idx
  ON public.cart_push_reminders (last_activity_at)
  WHERE reminder_24_sent_at IS NULL;

ALTER TABLE public.cart_push_reminders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cart_push_reminders FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.cart_push_reminders TO service_role;

CREATE OR REPLACE FUNCTION public.claim_due_cart_push_reminders(p_limit integer DEFAULT 100)
RETURNS TABLE (
  id uuid,
  endpoint text,
  shop_key text,
  item_count integer,
  last_activity_at timestamptz,
  reminder_stage smallint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  DELETE FROM public.cart_push_reminders AS expired
  WHERE expired.last_activity_at < now() - interval '30 days'
    AND (expired.processing_until IS NULL OR expired.processing_until <= now());

  RETURN QUERY
  WITH due AS (
    SELECT
      reminder.id,
      CASE
        WHEN reminder.reminder_1_sent_at IS NULL THEN 1::smallint
        ELSE 2::smallint
      END AS stage
    FROM public.cart_push_reminders AS reminder
    WHERE (reminder.processing_until IS NULL OR reminder.processing_until <= now())
      AND (
        (
          reminder.reminder_1_sent_at IS NULL
          AND reminder.last_activity_at <= now() - interval '1 hour'
        )
        OR (
          reminder.reminder_1_sent_at IS NOT NULL
          AND reminder.reminder_24_sent_at IS NULL
          AND reminder.last_activity_at <= now() - interval '24 hours'
        )
      )
    ORDER BY reminder.last_activity_at
    LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 100), 100))
    FOR UPDATE OF reminder SKIP LOCKED
  ),
  claimed AS (
    UPDATE public.cart_push_reminders AS reminder
    SET processing_until = now() + interval '10 minutes',
        updated_at = now()
    FROM due
    WHERE reminder.id = due.id
    RETURNING reminder.id, reminder.endpoint, reminder.shop_key,
      reminder.item_count, reminder.last_activity_at, due.stage
  )
  SELECT claimed.id, claimed.endpoint, claimed.shop_key, claimed.item_count,
    claimed.last_activity_at, claimed.stage
  FROM claimed;
END;
$function$;

CREATE OR REPLACE FUNCTION public.complete_cart_push_reminder(
  p_id uuid,
  p_last_activity_at timestamptz,
  p_stage integer,
  p_success boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF p_success THEN
    IF p_stage = 1 THEN
      UPDATE public.cart_push_reminders
      SET reminder_1_sent_at = now(),
          processing_until = NULL,
          updated_at = now()
      WHERE id = p_id
        AND last_activity_at = p_last_activity_at
        AND reminder_1_sent_at IS NULL;
    ELSIF p_stage = 2 THEN
      UPDATE public.cart_push_reminders
      SET reminder_24_sent_at = now(),
          processing_until = NULL,
          updated_at = now()
      WHERE id = p_id
        AND last_activity_at = p_last_activity_at
        AND reminder_1_sent_at IS NOT NULL
        AND reminder_24_sent_at IS NULL;
    ELSE
      RAISE EXCEPTION 'Invalid cart reminder stage: %', p_stage;
    END IF;
  ELSE
    UPDATE public.cart_push_reminders
    SET processing_until = NULL,
        updated_at = now()
    WHERE id = p_id
      AND last_activity_at = p_last_activity_at;
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.claim_due_cart_push_reminders(integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_due_cart_push_reminders(integer)
  TO service_role;

REVOKE ALL ON FUNCTION public.complete_cart_push_reminder(uuid, timestamptz, integer, boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_cart_push_reminder(uuid, timestamptz, integer, boolean)
  TO service_role;

COMMIT;
