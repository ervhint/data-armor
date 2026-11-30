-- Act as Admin (U5, D-35): the one letter the demo admin changed, so Undo can put it back and Open can mark the field.
-- `{ field, at, was }`, or null when the row is as saved. Written only by the BFF with the service key (D-26).
alter table public.customers add column admin_change jsonb;
