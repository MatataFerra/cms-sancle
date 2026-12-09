-- Least-privilege role for the running app (DATABASE_URL in Vercel).
--
-- The app only reads and writes rows. Migrations keep running as the database owner
-- (DATABASE_URL_UNPOOLED, used by `pnpm db:migrate` in the Vercel build and locally), so a
-- bug or an injection in the app can't drop, alter or truncate tables.
--
-- Run it once per Neon branch, in the SQL Editor, connected to the app's database (cms_sancle)
-- as the owner role the migrations use (cms_sancle_owner), after replacing the password. Generate one with:
--   openssl rand -base64 32 | tr -d '/+='
--
-- Create the role here, not in Neon's "Roles" page: roles made there join neon_superuser,
-- which is exactly the power this role must not have.

create role sancle_app with login password 'REEMPLAZAR-POR-LA-CONTRASEÑA';

do $$ begin
  execute format('grant connect on database %I to sancle_app', current_database());
end $$;
grant usage on schema public to sancle_app;
revoke create on schema public from sancle_app;

-- Existing tables: rows only. No DDL, no TRUNCATE, no ownership.
grant select, insert, update, delete on all tables in schema public to sancle_app;
grant usage, select on all sequences in schema public to sancle_app;

-- Tables future migrations create (as the owner running this script) get the same grants.
alter default privileges in schema public
  grant select, insert, update, delete on tables to sancle_app;
alter default privileges in schema public
  grant usage, select on sequences to sancle_app;
