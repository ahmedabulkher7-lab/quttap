// أدوات اختبارات قاعدة البيانات المحلية: مستخدمين حقيقيين في Supabase Auth، وكل واحد بجلسته.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import pg from "pg";
import type { Database } from "@/lib/supabase/database.types";

export const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
export const API_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** Supabase المحلي شغال، والـ schema فيها الجدول ده. */
export async function localDbHas(table: string): Promise<boolean> {
  if (!API_URL || !ANON_KEY || !SERVICE_KEY) return false;
  const client = new pg.Client({ connectionString: DB_URL, connectionTimeoutMillis: 1500 });
  try {
    await client.connect();
    const { rows } = await client.query<{ ok: boolean }>("select to_regclass($1) is not null as ok", [table]);
    return rows[0]?.ok ?? false;
  } catch {
    return false;
  } finally {
    await client.end().catch(() => undefined);
  }
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false } } as const;

export const adminClient = () => createClient<Database>(API_URL!, SERVICE_KEY!, noSession);
export const anonClient = () => createClient<Database>(API_URL!, ANON_KEY!, noSession);

export type TestUser = { id: string; email: string; client: SupabaseClient<Database> };

const PASSWORD = "test-password-123";
const runId = Date.now().toString(36);
let counter = 0;

export function testEmail(label: string) {
  counter += 1;
  return `${label}-${runId}-${counter}@test.local`;
}

/** يعمل حساب مؤكد بالـ metadata دي (زي ما صفحات التسجيل بتبعتها)، ويرجّع client داخل بيه. */
export async function createUser(label: string, metadata: Record<string, string>): Promise<TestUser> {
  const email = testEmail(label);
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: metadata,
  });
  if (error || !data.user) throw new Error(`createUser ${label}: ${error?.message}`);
  const client = createClient<Database>(API_URL!, ANON_KEY!, noSession);
  const signIn = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (signIn.error) throw new Error(`signIn ${label}: ${signIn.error.message}`);
  return { id: data.user.id, email, client };
}

export async function deleteUsers(ids: string[]) {
  const admin = adminClient();
  for (const id of ids) await admin.auth.admin.deleteUser(id);
}
