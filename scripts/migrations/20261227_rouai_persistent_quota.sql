-- Persistent, serverless-safe RouAI request quotas.
-- Only a one-way SHA-256 visitor token is stored; no raw IP address is persisted.

CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE IF NOT EXISTS private.rouai_rate_limits (
  scope_key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX IF NOT EXISTS rouai_rate_limits_updated_at_idx
  ON private.rouai_rate_limits (updated_at);

REVOKE ALL ON TABLE private.rouai_rate_limits FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.consume_rouai_request_quota(
  p_store_slug text,
  p_visitor_hash text
)
RETURNS TABLE (allowed boolean, retry_after integer)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path TO private, public, extensions, pg_temp
AS $function$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_keys text[];
  v_limits integer[] := ARRAY[8, 120];
  v_key text;
  v_limit integer;
  v_window timestamptz;
  v_count integer;
  v_index integer;
BEGIN
  IF p_store_slug IS NULL
     OR length(btrim(p_store_slug)) < 1
     OR length(p_store_slug) > 120
     OR p_visitor_hash IS NULL
     OR p_visitor_hash !~ '^[0-9a-f]{64}$' THEN
    RETURN QUERY SELECT false, 60;
    RETURN;
  END IF;

  v_keys := ARRAY[
    'visitor:' || p_store_slug || ':' || p_visitor_hash,
    'store:' || p_store_slug
  ];

  FOR v_index IN 1..array_length(v_keys, 1) LOOP
    v_key := v_keys[v_index];
    v_limit := v_limits[v_index];

    PERFORM pg_advisory_xact_lock(hashtextextended(v_key, 0));

    INSERT INTO private.rouai_rate_limits (
      scope_key, window_started_at, request_count, updated_at
    )
    VALUES (v_key, v_now, 0, v_now)
    ON CONFLICT (scope_key) DO NOTHING;

    SELECT window_started_at, request_count
      INTO v_window, v_count
    FROM private.rouai_rate_limits
    WHERE scope_key = v_key
    FOR UPDATE;

    IF v_window <= v_now - interval '1 minute' THEN
      UPDATE private.rouai_rate_limits
      SET window_started_at = v_now,
          request_count = 1,
          updated_at = v_now
      WHERE scope_key = v_key;
    ELSIF v_count >= v_limit THEN
      RETURN QUERY
        SELECT false,
          GREATEST(
            1,
            CEIL(EXTRACT(EPOCH FROM (v_window + interval '1 minute' - v_now)))::integer
          );
      RETURN;
    ELSE
      UPDATE private.rouai_rate_limits
      SET request_count = request_count + 1,
          updated_at = v_now
      WHERE scope_key = v_key;
    END IF;
  END LOOP;

  -- Opportunistic bounded cleanup; it runs on roughly one in every 100 requests.
  IF random() < 0.01 THEN
    DELETE FROM private.rouai_rate_limits
    WHERE updated_at < v_now - interval '2 days';
  END IF;

  RETURN QUERY SELECT true, 0;
END;
$function$;

REVOKE ALL ON FUNCTION public.consume_rouai_request_quota(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.consume_rouai_request_quota(text, text) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rouai_request_quota(text, text) TO anon, authenticated;

COMMENT ON FUNCTION public.consume_rouai_request_quota(text, text)
IS 'Atomic, persistent per-visitor and per-store RouAI request rate limit for serverless deployments; stores only a SHA-256 visitor token.';
