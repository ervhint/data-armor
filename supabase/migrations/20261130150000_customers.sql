-- The Try It example table (PLAN §3, D-15). A secret field's column stays null: its value is only inside `armor.box` (I-1).
-- Written and read only by the BFF with the service key (D-26, NF-7).
create table public.customers (
  id bigint generated always as identity primary key,
  owner text not null check (owner ~ '^qor1[02-9ac-hj-np-z]{38}$'),
  readers text[] not null check (owner = any (readers)),
  name text,
  phone text,
  note text,
  armor jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.customers enable row level security;
-- No policies on purpose: only the BFF's service role gets in.
revoke all on public.customers from anon, authenticated;
grant select, insert, update, delete on public.customers to service_role;
