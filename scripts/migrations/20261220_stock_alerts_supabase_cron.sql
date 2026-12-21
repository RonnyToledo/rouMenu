begin;

alter table public.stock_alerts
  add column if not exists processing_at timestamptz;

create index if not exists stock_alerts_pending_processing_idx
  on public.stock_alerts (created_at, id)
  where active is true and notified_at is null;

create or replace function public.claim_stock_alerts(p_limit integer default 200)
returns table (
  id bigint,
  product_id text,
  variant_id uuid,
  email text
)
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'Only the service role can claim stock alerts'
      using errcode = '42501';
  end if;

  return query
  with candidates as (
    select alert.id
    from public.stock_alerts as alert
    where alert.active is true
      and alert.notified_at is null
      and (
        alert.processing_at is null
        or alert.processing_at < now() - interval '20 minutes'
      )
    order by alert.created_at, alert.id
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 200), 500))
  ),
  claimed as (
    update public.stock_alerts as alert
    set processing_at = now()
    from candidates
    where alert.id = candidates.id
    returning alert.id, alert.product_id, alert.variant_id, alert.email
  )
  select claimed.id, claimed.product_id, claimed.variant_id, claimed.email
  from claimed;
end;
$function$;

revoke all on function public.claim_stock_alerts(integer) from public, anon, authenticated;
grant execute on function public.claim_stock_alerts(integer) to service_role;

drop policy if exists stock_alerts_insert_own on public.stock_alerts;
create policy stock_alerts_insert_own
on public.stock_alerts
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.products as product
    where product.product_id = stock_alerts.product_id
      and public.is_public_product(product.product_id)
      and public.store_has_feature(product.store_id, 'stock_alerts')
  )
);

create or replace function public.get_public_store_features(tienda_slug text)
returns jsonb
language sql
stable
security definer
set search_path to ''
as $function$
  select case
    when public.is_public_store(store.id_uuid) then jsonb_build_object(
      'stock_alerts', coalesce(public.store_has_feature(store.id_uuid, 'stock_alerts'), false),
      'product_comparison', coalesce(public.store_has_feature(store.id_uuid, 'product_comparison'), false)
    )
    else '{}'::jsonb
  end
  from public.stores as store
  where store.slug = tienda_slug
  limit 1;
$function$;

revoke all on function public.get_public_store_features(text) from public;
grant execute on function public.get_public_store_features(text) to anon, authenticated, service_role;

create or replace function private.invoke_stock_alerts_cron()
returns bigint
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_secret text;
  v_request_id bigint;
begin
  select decrypted_secret
    into v_secret
  from vault.decrypted_secrets
  where name = 'roumenu_stock_alerts_cron_secret'
  limit 1;

  if nullif(v_secret, '') is null then
    raise exception 'Missing Vault secret: roumenu_stock_alerts_cron_secret';
  end if;

  select net.http_post(
    url := 'https://roumenu.vercel.app/api/cron/stock-alerts',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || v_secret,
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  )
  into v_request_id;

  return v_request_id;
end;
$function$;

revoke all on function private.invoke_stock_alerts_cron() from public, anon, authenticated;
grant execute on function private.invoke_stock_alerts_cron() to postgres;

create or replace function private.schedule_stock_alerts_cron()
returns bigint
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_job_id bigint;
begin
  if not exists (
    select 1
    from vault.decrypted_secrets
    where name = 'roumenu_stock_alerts_cron_secret'
      and nullif(decrypted_secret, '') is not null
  ) then
    raise exception 'Create the Vault secret roumenu_stock_alerts_cron_secret first';
  end if;

  perform cron.unschedule(jobid)
  from cron.job
  where jobname = 'stock-alerts';

  select cron.schedule(
    'stock-alerts',
    '0 8 * * *',
    'select private.invoke_stock_alerts_cron();'
  ) into v_job_id;

  return v_job_id;
end;
$function$;

revoke all on function private.schedule_stock_alerts_cron() from public, anon, authenticated;
grant execute on function private.schedule_stock_alerts_cron() to postgres;

-- The schedule is installed only when the existing Vercel CRON_SECRET has
-- been copied into Supabase Vault as roumenu_stock_alerts_cron_secret.
do $schedule$
begin
  if exists (
    select 1
    from vault.decrypted_secrets
    where name = 'roumenu_stock_alerts_cron_secret'
      and nullif(decrypted_secret, '') is not null
  ) then
    perform private.schedule_stock_alerts_cron();
  end if;
end;
$schedule$;

commit;
