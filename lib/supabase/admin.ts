import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/**
 * Client بصلاحية service_role: بيتخطى RLS، وعشان كده server-only.
 * الاستخدام الوحيد دلوقتي: قارئ التطوير اللي رخصته مش متأكدة (enabled = false)،
 * وده بيشتغل بس برا الـ production. شوف lib/quran/reciter.ts.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set (server-only, see .env.example)");
  return createClient<Database>(supabaseEnv().url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
