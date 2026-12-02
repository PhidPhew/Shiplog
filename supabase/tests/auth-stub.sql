-- Test-only stand-in for the parts of Supabase the migration depends on.
-- On real Supabase these already exist. Here they let the RLS tests run on a
-- plain Postgres, with auth.uid() read from the same setting Supabase uses.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end
$$;

create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key
);

create or replace function auth.uid()
returns uuid
language sql stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;

-- No default table grants here: this matches a Supabase project with
-- "Grant API access to new tables automatically" turned off, so the tests
-- prove the migration grants everything the app needs by itself.
