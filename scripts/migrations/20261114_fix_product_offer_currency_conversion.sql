BEGIN;

DO $migration$
DECLARE
  v_function_oid oid;
  v_function_count integer;
  v_definition text;
  v_old_guard constant text := 'when m.valor > 0 and tgt.valor is not null';
  v_new_guard constant text := 'when m.valor > 0 and tgt.valor > 0';
  v_old_formula constant text := 'then v.price / m.valor * tgt.valor';
  v_new_formula constant text := 'then (v.price * m.valor) / tgt.valor';
BEGIN
  SELECT count(*)
  INTO v_function_count
  FROM pg_proc AS p
  JOIN pg_namespace AS n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = 'search_product_offers';

  IF v_function_count <> 1 THEN
    RAISE EXCEPTION
      'Expected one public.search_product_offers function, found %',
      v_function_count;
  END IF;

  SELECT p.oid
  INTO v_function_oid
  FROM pg_proc AS p
  JOIN pg_namespace AS n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = 'search_product_offers';

  v_definition := pg_get_functiondef(v_function_oid);

  IF position(v_new_guard IN v_definition) > 0
    AND position(v_new_formula IN v_definition) > 0 THEN
    RAISE NOTICE 'Currency conversion is already corrected.';
  ELSIF position(v_old_guard IN v_definition) > 0
    AND position(v_old_formula IN v_definition) > 0 THEN
    v_definition := replace(v_definition, v_old_guard, v_new_guard);
    v_definition := replace(v_definition, v_old_formula, v_new_formula);
    EXECUTE v_definition;
  ELSE
    RAISE EXCEPTION
      'Unexpected search_product_offers definition; refusing to replace it.';
  END IF;
END;
$migration$;

COMMIT;
