import { createClient } from "@supabase/supabase-js";

// Server only: the service key never reaches the browser (no NEXT_PUBLIC_ prefix, NF-7).
export const db = () =>
  createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!, { auth: { persistSession: false } });
