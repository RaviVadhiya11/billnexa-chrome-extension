create table if not exists public.billnexa_webhook_events(event_id text primary key check(length(event_id)<=128),event_type text not null check(length(event_type)<=100),subscription_id text not null check(length(subscription_id)<=128),event_time timestamptz not null,received_at timestamptz not null default now());
alter table public.billnexa_webhook_events enable row level security;
revoke all on public.billnexa_webhook_events from public, anon, authenticated;
grant select,insert on public.billnexa_webhook_events to service_role;
create index if not exists billnexa_webhook_subscription_time on public.billnexa_webhook_events(subscription_id,event_time desc);