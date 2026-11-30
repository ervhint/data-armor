import { createClient } from "@supabase/supabase-js";
import { expect, test } from "vitest";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;
const STAGING_REF = "jebjiiquunqignkvjwgk";

// T-0.5: the server key reaches Staging (never Prod). Skipped until .env.local holds the keys.
test.skipIf(!url || !key)("server key reaches Staging", async () => {
  expect(url).toContain(STAGING_REF);
  const { error } = await createClient(url!, key!).auth.admin.listUsers({ perPage: 1 });
  expect(error).toBeNull();
});
