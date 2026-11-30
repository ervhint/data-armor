-- Signed recipient cards (D-27). Written and read only by the BFF with the service key (D-26, NF-7).
create table public.cards (
  address text primary key check (address ~ '^qor1[02-9ac-hj-np-z]{38}$'),
  card jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.cards enable row level security;
-- No policies on purpose: anon and authenticated get nothing.
revoke all on public.cards from anon, authenticated;
