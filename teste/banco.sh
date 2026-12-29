#!/bin/bash
# Sobe um Postgres descartável com o mínimo do Supabase (auth.users, storage.buckets e os papéis) e aplica as migrações.
set -e
B=/usr/lib/postgresql/16/bin; D=/tmp/pg/d; R="runuser -u postgres --"
$R $B/pg_ctl -D $D stop -m immediate >/dev/null 2>&1 || true; rm -rf $D
$R $B/initdb -D $D -A trust >/dev/null; $R $B/pg_ctl -D $D -o "-p 5544 -k /tmp/pg" -l /tmp/pg/log -w start >/dev/null
P="psql -q -v ON_ERROR_STOP=1 -h /tmp/pg -p 5544 -U postgres"
$P -c "create role anon; create role authenticated; create role service_role login bypassrls; create schema auth; create table auth.users(id uuid primary key default gen_random_uuid(), email text, senha text); create schema storage; create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);"
for f in supabase/migrations/*.sql; do $P -f $f; done
echo banco pronto
