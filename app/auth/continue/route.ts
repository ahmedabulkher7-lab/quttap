import { type NextRequest, NextResponse } from "next/server";
import { getSessionProfile, ROLE_HOME } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** بعد الدخول: لو الحساب اتعمل بدعوة لسه متقبلتش يرجع لها، وإلا يروح لصفحة دوره. */
export async function GET(request: NextRequest) {
  const profile = await getSessionProfile();
  if (!profile) return NextResponse.redirect(new URL("/login", request.url));

  if (profile.signupInviteCode) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("invite_preview", { p_code: profile.signupInviteCode });
    if (data?.[0]?.valid) {
      return NextResponse.redirect(new URL(`/join/${encodeURIComponent(profile.signupInviteCode)}`, request.url));
    }
  }
  return NextResponse.redirect(new URL(ROLE_HOME[profile.role], request.url));
}
