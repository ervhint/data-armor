-- Sign-in nonces (D-32). The BFF adds one per sign-in and deletes it when it's used, so a message works once (AC-2.4).
create table public.sign_in_nonces (
  nonce text primary key check (nonce ~ '^[0-9a-f]{32}$'),
  created_at timestamptz not null default now()
);

alter table public.sign_in_nonces enable row level security;
-- No policies on purpose: only the BFF's service role gets in (D-26, NF-7).
revoke all on public.sign_in_nonces from anon, authenticated;
grant select, insert, delete on public.sign_in_nonces to service_role;
