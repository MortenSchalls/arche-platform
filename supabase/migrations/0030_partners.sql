-- Archē platform: partners who introduce clients (Morten, 7 Dec 2026; CLAUDE.md "Partners"; Partner Agreement draft 0.3).
-- A partner company introduces a client's enquiry; each introduction has its own Introduction ID (PTR-0007-0012) and the
-- partner follows it on its own page (partner.html) through Registered, Quoted, Confirmed, Payable, Paid, Discount given or
-- Closed. Partners never get a portal profile, so none of the portal's own tables open to them (is_member() stays false):
-- every partner read and write goes through the server (/api/partner) with the secret key. These tables are for the
-- Director only in the browser. Books: a share that becomes payable posts Dr 5010 Introducer and partner fees / Cr 2210
-- Introducer fees payable; a payment the Director records posts Dr 2210 / Cr 1000 bank. Never bank details. Safe to run twice.

create table if not exists public.partners (
  id text primary key check (id ~ '^PTR-[0-9]{4}$'),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.partner_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  partner_id text not null references public.partners(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.partner_intros (
  id text primary key check (id ~ '^PTR-[0-9]{4}-[0-9]{4}$'),
  partner_id text not null references public.partners(id),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists partner_intros_partner on public.partner_intros (partner_id);
-- one introduction per trip: only that one booking counts, and a trip never carries two partners' shares
create unique index if not exists partner_intros_one_trip on public.partner_intros ((data->'trip'->>'bid'), (data->'trip'->>'did')) where data ? 'trip';
create table if not exists public.partner_payments (
  id text primary key,
  partner_id text not null references public.partners(id),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.partners enable row level security;
alter table public.partner_users enable row level security;
alter table public.partner_intros enable row level security;
alter table public.partner_payments enable row level security;
do $$ begin
  drop policy if exists p_dir on public.partners;          create policy p_dir on public.partners for select using (public.my_role() = 'owner');
  drop policy if exists p_dir on public.partner_users;     create policy p_dir on public.partner_users for select using (public.my_role() = 'owner');
  drop policy if exists p_dir on public.partner_intros;    create policy p_dir on public.partner_intros for select using (public.my_role() = 'owner');
  drop policy if exists p_dir on public.partner_payments;  create policy p_dir on public.partner_payments for select using (public.my_role() = 'owner');
end $$;
revoke insert, update, delete on public.partners, public.partner_users, public.partner_intros, public.partner_payments from anon, authenticated;

-- a payment, once recorded, is never changed or deleted (a mistake is put right in Books by a reversal)
create or replace function public.partner_payment_lock() returns trigger language plpgsql as $$
begin raise exception 'A recorded partner payment cannot be changed or deleted.'; end $$;
drop trigger if exists partner_payment_lock on public.partner_payments;
create trigger partner_payment_lock before update or delete on public.partner_payments for each row execute function public.partner_payment_lock();

-- Books: the share becomes payable (once per introduction; the amount is frozen when it becomes payable)
create or replace function public.acct_partner_intro_post() returns trigger language plpgsql security definer set search_path = public as $$
declare k text := 'pintro:' || new.id; amt numeric := acct_num(new.data->'payable'->>'amount');
begin
  begin
    if new.data->'payable' is not null and amt > 0 and coalesce(new.data->>'disc', '') <> 'true' then
      perform acct_post(acct_date(new.data->'payable'->>'date'), 'Partner share payable: ' || new.id, k || ':payable', 'auto',
        jsonb_build_array(jsonb_build_object('account','5010','debit',amt,'ref',k), jsonb_build_object('account','2210','credit',amt,'ref',k)));
    end if;
  exception when others then
    insert into acct_errors (source, message, data) values (k, left(sqlerrm, 300), jsonb_build_object('table', 'partner_intros'));
  end;
  return new;
end $$;
drop trigger if exists acct_partner_intro_post on public.partner_intros;
create trigger acct_partner_intro_post after insert or update on public.partner_intros for each row execute function public.acct_partner_intro_post();

-- Books: the partner company's invoice paid through the banking partner
create or replace function public.acct_partner_pay_post() returns trigger language plpgsql security definer set search_path = public as $$
declare k text := 'ppay:' || new.id; amt numeric := acct_num(new.data->>'amount');
begin
  begin
    if amt > 0 then
      perform acct_post(acct_date(new.data->>'date'), 'Partner share paid: ' || new.partner_id || coalesce(' invoice ' || nullif(new.data->>'invoice', ''), ''), k, 'auto',
        jsonb_build_array(jsonb_build_object('account','2210','debit',amt,'ref',k), jsonb_build_object('account','1000','credit',amt,'ref',k)));
    end if;
  exception when others then
    insert into acct_errors (source, message, data) values (k, left(sqlerrm, 300), jsonb_build_object('table', 'partner_payments'));
  end;
  return new;
end $$;
drop trigger if exists acct_partner_pay_post on public.partner_payments;
create trigger acct_partner_pay_post after insert on public.partner_payments for each row execute function public.acct_partner_pay_post();

-- a payment recorded in one step: the introductions are locked, must all be this partner's, payable and not yet paid; the
-- payment and the "paid" marks are written together, so two presses or a failure half-way can never pay twice
create or replace function public.partner_pay(p_id text, p_partner text, p_ids text[], p_data jsonb) returns numeric
language plpgsql security definer set search_path = public as $$
declare total numeric := 0; n int := 0; r record;
begin
  for r in select id, partner_id, data from partner_intros where id = any(p_ids) for update loop
    if r.partner_id <> p_partner or r.data->'payable' is null or r.data->'paid' is not null or coalesce(r.data->>'disc', '') = 'true'
       or acct_num(r.data->'payable'->>'amount') <= 0 then raise exception 'Only payable introductions of this partner, not yet paid, can be paid (%).', r.id; end if;
    total := total + acct_num(r.data->'payable'->>'amount'); n := n + 1;
  end loop;
  if n <> coalesce(array_length(p_ids, 1), 0) then raise exception 'An introduction was not found.'; end if;
  insert into partner_payments (id, partner_id, data) values (p_id, p_partner, p_data || jsonb_build_object('amount', total, 'intros', to_jsonb(p_ids)));
  update partner_intros set data = data || jsonb_build_object('paid', jsonb_build_object('paymentId', p_id, 'at', now(), 'date', p_data->>'date')), updated_at = now() where id = any(p_ids);
  return total;
end $$;
revoke execute on function public.partner_pay(text, text, text[], jsonb) from anon, authenticated, public;

-- internal training audio is for portal members only (partners sign in too, but have no portal profile)
do $$ begin
  if to_regclass('storage.objects') is not null then
    execute 'drop policy if exists "academy audio: signed-in members listen" on storage.objects';
    execute 'create policy "academy audio: signed-in members listen" on storage.objects for select to authenticated using (bucket_id = ''academy-audio'' and public.is_member())';
  end if;
end $$;

-- lets the Director's Today step see that this has run
create or replace function public.partners_ready() returns boolean language sql stable as $$ select true $$;
grant execute on function public.partners_ready() to authenticated;
