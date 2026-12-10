export type SupabaseEnv = {
  url: string;
  publishableKey: string;
};

type RawEnv = Record<string, string | undefined>;

/**
 * يقرأ إعدادات Supabase العامة ويتأكد من وجودها.
 * المفتاح هنا هو المفتاح العام (publishable/anon) فقط؛ مفتاح service_role لا يُستخدم في الواجهة أبدًا.
 */
export function readSupabaseEnv(env: RawEnv): SupabaseEnv {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  const missing: string[] = [];
  if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!publishableKey) missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  if (!url || !publishableKey) {
    throw new Error(`Missing Supabase env vars: ${missing.join(", ")}. See .env.example.`);
  }

  try {
    new URL(url);
  } catch {
    throw new Error(`NEXT_PUBLIC_SUPABASE_URL is not a valid URL: ${url}`);
  }

  return { url, publishableKey };
}

/**
 * القيم لازم تتقري بالاسم الصريح عشان Next.js يقدر يحطها في كود المتصفح وقت البناء.
 */
export function supabaseEnv(): SupabaseEnv {
  return readSupabaseEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
