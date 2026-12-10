import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type Role = Database["public"]["Enums"]["user_role"];

export const ROLE_HOME: Record<Role, string> = {
  teacher: "/teacher",
  student: "/student",
  parent: "/parent",
  admin: "/admin",
};

export const ROLE_LABEL: Record<Role, string> = {
  teacher: "محفظ",
  student: "طالب",
  parent: "ولي أمر",
  admin: "أدمن",
};

export type SessionProfile = {
  id: string;
  role: Role;
  fullName: string;
  isMinor: boolean;
  email: string | null;
  /** كود الدعوة اللي الحساب اتعمل بيه (لو لسه مستخدمش، بنرجّعه لصفحة الدعوة) */
  signupInviteCode: string | null;
};

/** المستخدم الحالي وبروفايله، أو null لو مش داخل. */
export async function getSessionProfile(): Promise<SessionProfile | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name, is_minor")
    .eq("id", claims.sub)
    .maybeSingle();
  if (!profile) return null;

  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: profile.id,
    role: profile.role,
    fullName: profile.full_name,
    isMinor: profile.is_minor,
    email: typeof claims.email === "string" ? claims.email : null,
    signupInviteCode: typeof meta.invite_code === "string" ? meta.invite_code : null,
  };
}

/** للشاشات المحمية: اللي مش داخل يروح للدخول، واللي دوره غلط يروح لصفحته. */
export async function requireRole(...roles: Role[]): Promise<SessionProfile> {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (!roles.includes(profile.role)) redirect(ROLE_HOME[profile.role]);
  return profile;
}

/** مسار رجوع آمن بعد الدخول: مسار داخلي بس. */
export function safeNextPath(next: unknown): string | null {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  return next;
}
