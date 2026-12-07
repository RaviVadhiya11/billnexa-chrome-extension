-- Applied to existing project; dedicated BillNexa tables.
create table if not exists public.billnexa_cloud_backups(user_id uuid primary key references auth.users(id) on delete cascade,payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=2097152),updated_at timestamptz not null default now());
alter table public.billnexa_cloud_backups enable row level security;
revoke all on public.billnexa_cloud_backups from anon,authenticated;
grant select,delete on public.billnexa_cloud_backups to authenticated;
grant all on public.billnexa_cloud_backups to service_role;
drop policy if exists billnexa_read_own on public.billnexa_cloud_backups;
create policy billnexa_read_own on public.billnexa_cloud_backups for select to authenticated using((select auth.uid())=user_id);
drop policy if exists billnexa_delete_own on public.billnexa_cloud_backups;
create policy billnexa_delete_own on public.billnexa_cloud_backups for delete to authenticated using((select auth.uid())=user_id);
create table if not exists public.billnexa_subscriptions(user_id uuid primary key references auth.users(id) on delete cascade,attempt_id uuid not null default gen_random_uuid(),plan_key text not null check(plan_key in ('monthly','yearly')),paypal_id text unique,created_at timestamptz not null default now());
alter table public.billnexa_subscriptions enable row level security;
revoke all on public.billnexa_subscriptions from anon,authenticated;
grant all on public.billnexa_subscriptions to service_role;