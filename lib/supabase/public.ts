import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/**
 * Client من غير cookies بالمفتاح العام: للبيانات العامة (نص القرآن)،
 * وينفع يتستخدم جوه "use cache" لأنه مش مربوط بطلب المستخدم.
 */
export function createPublicClient() {
  const { url, publishableKey } = supabaseEnv();
  return createClient<Database>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
