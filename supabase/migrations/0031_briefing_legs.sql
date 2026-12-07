-- Archē platform: the weekly broker briefing and empty-leg alerts (Morten, 7 Dec 2026: "YES to all").
-- 1. briefings: one issue a week (id BR-2026-W50), a draft until the Director presses Send; then each person it went to
--    gets one short email with a link and reads it in the portal. briefing_reads is the read log ("I have read this").
-- 2. leg_alerts: each empty-leg email a broker sent: the leg, who sent it, and the sign-up ids it went to (never addresses).
--    Sign-ups stay in website_enquiries (type alert, SQL 0019); unsubscribe deletes the row at once, and the contacts sweep
--    deletes it 12 months after sign-up.
-- Every write goes through the portal's server (/api/briefing, /api/legs) with the secret key; in the browser only the
-- Director can read these tables (backup, checks). Safe to run twice.

create table if not exists public.briefings (
  id text primary key check (id ~ '^BR-[0-9]{4}-W[0-9]{2}$'),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.briefing_reads (
  briefing_id text not null references public.briefings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  primary key (briefing_id, user_id)
);
create table if not exists public.leg_alerts (
  id uuid primary key default gen_random_uuid(),
  by uuid references auth.users(id) on delete set null,
  at timestamptz not null default now(),
  data jsonb not null default '{}'::jsonb
);

alter table public.briefings enable row level security;
alter table public.briefing_reads enable row level security;
alter table public.leg_alerts enable row level security;
revoke all on public.briefings, public.briefing_reads, public.leg_alerts from anon, authenticated;
grant select on public.briefings, public.briefing_reads, public.leg_alerts to authenticated;
drop policy if exists briefings_dir on public.briefings;
drop policy if exists briefing_reads_dir on public.briefing_reads;
drop policy if exists leg_alerts_dir on public.leg_alerts;
create policy briefings_dir on public.briefings for select using (public.my_role() = 'owner');
create policy briefing_reads_dir on public.briefing_reads for select using (public.my_role() = 'owner');
create policy leg_alerts_dir on public.leg_alerts for select using (public.my_role() = 'owner');

-- the Director's To do item ticks itself once these tables exist
create or replace function public.briefing_ready() returns boolean language sql stable security definer set search_path = public as $$
  select to_regclass('public.briefings') is not null and to_regclass('public.briefing_reads') is not null and to_regclass('public.leg_alerts') is not null
$$;
grant execute on function public.briefing_ready() to authenticated;
