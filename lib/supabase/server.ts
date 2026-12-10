import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

/**
 * Supabase client للـ Server Components والـ Server Actions والـ Route Handlers.
 * بيتعمل جديد في كل request، ومتحفظوش في متغير عام.
 */
export async function createClient() {
  const { url, publishableKey } = supabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components مينفعش تكتب cookies. تجديد الجلسة هيتعمل في الـ proxy في المرحلة 2.
        }
      },
    },
  });
}
