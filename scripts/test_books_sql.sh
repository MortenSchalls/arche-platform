#!/bin/sh
# Runs supabase/migrations/0023_books.sql, 0024_books_auto.sql, 0025_books_fee.sql, 0026_books_accounts.sql, 0029_books_refunds.sql and supabase/tests/books.sql, then 0030_partners.sql and supabase/tests/partners.sql on a throwaway local Postgres (example data only).
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd); BIN=${PGBIN:-/usr/lib/postgresql/16/bin}; D=$(mktemp -d); PORT=${PGPORT_TEST:-55432}
chmod 777 "$D"; RUN() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else sh -c "$*"; fi; }
RUN "$BIN/initdb -D $D/db -U postgres -A trust >/dev/null"
RUN "$BIN/pg_ctl -D $D/db -o '-p $PORT -k $D' -l $D/log start >/dev/null"
trap 'RUN "$BIN/pg_ctl -D $D/db stop -m fast >/dev/null"; rm -rf "$D"' EXIT
P="psql -h $D -p $PORT -U postgres -q -v ON_ERROR_STOP=1"
RUN "$P -c \"create role anon; create role authenticated; create schema auth; create table auth.users (id uuid primary key);
  create table public.trip_status (owner_id uuid not null references auth.users(id), id text not null, data jsonb not null, updated_at timestamptz default now(), primary key (owner_id, id));
  create table public.payouts (owner_id uuid not null references auth.users(id), id text not null, data jsonb not null, updated_at timestamptz default now(), primary key (owner_id, id));
  create schema storage; create table storage.buckets (id text primary key, name text, public boolean);
  grant usage on schema public to authenticated; grant select on all tables in schema public to authenticated;\""
RUN "$P -f $ROOT/supabase/migrations/0023_books.sql" >/dev/null
RUN "$P -f $ROOT/supabase/migrations/0023_books.sql" >/dev/null   # safe to run twice
RUN "$P -f $ROOT/supabase/migrations/0024_books_auto.sql" >/dev/null
RUN "$P -f $ROOT/supabase/migrations/0024_books_auto.sql" >/dev/null   # safe to run twice
RUN "$P -f $ROOT/supabase/migrations/0025_books_fee.sql" >/dev/null
RUN "$P -f $ROOT/supabase/migrations/0025_books_fee.sql" >/dev/null   # safe to run twice
RUN "$P -f $ROOT/supabase/migrations/0026_books_accounts.sql" >/dev/null
RUN "$P -f $ROOT/supabase/migrations/0026_books_accounts.sql" >/dev/null   # safe to run twice
RUN "$P -f $ROOT/supabase/migrations/0029_books_refunds.sql" >/dev/null
RUN "$P -f $ROOT/supabase/migrations/0029_books_refunds.sql" >/dev/null   # safe to run twice
RUN "$P -f $ROOT/supabase/tests/books.sql"
# partners (SQL 0030, Morten 7 Dec 2026): needs the portal's my_role(); a stand-in here
RUN "$P -c \"create table if not exists public.profiles (id uuid primary key, role text); create or replace function public.my_role() returns text language sql stable as 'select role from public.profiles where id = auth.uid()'; \"" 2>/dev/null || RUN "$P -c \"create or replace function auth.uid() returns uuid language sql stable as 'select null::uuid'; create table if not exists public.profiles (id uuid primary key, role text); create or replace function public.my_role() returns text language sql stable as 'select role from public.profiles where id = auth.uid()';\""
RUN "$P -f $ROOT/supabase/migrations/0030_partners.sql" >/dev/null
RUN "$P -f $ROOT/supabase/migrations/0030_partners.sql" >/dev/null   # safe to run twice
RUN "$P -f $ROOT/supabase/tests/partners.sql"
