-- New tables aren't granted to the API roles by default; only the BFF's service role gets in.
grant select, insert, update, delete on public.cards to service_role;
