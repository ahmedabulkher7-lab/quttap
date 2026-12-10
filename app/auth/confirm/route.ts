import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** لينك تأكيد البريد ولينك الدخول السحري (من رسايل Supabase). */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const target = new URL("/auth/continue", request.url);

  if (tokenHash) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type: "email", token_hash: tokenHash });
    if (!error) return NextResponse.redirect(target);
  }
  return NextResponse.redirect(new URL("/login?error=link", request.url));
}
