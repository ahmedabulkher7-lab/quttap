"use server";

import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  error?: string;
  notice?: string;
  /** القيم اللي اتكتبت (من غير كلمة السر) عشان متتمسحش لما يطلع خطأ */
  values?: Record<string, string>;
} | null;

/** خطأ مع إرجاع اللي المستخدم كتبه، ما عدا كلمة السر. */
function fail(error: string, form: FormData): FormState {
  const values: Record<string, string> = {};
  for (const [k, v] of form.entries()) {
    if (typeof v === "string" && k !== "password" && !k.startsWith("$")) values[k] = v;
  }
  return { error, values };
}

const field = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
};

/** رسايل Supabase بالعربي. اللي مش معروف بيطلع رسالة عامة من غير تفاصيل. */
function arabicAuthError(message: string): string {
  if (/invalid login credentials/i.test(message)) return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if (/email not confirmed/i.test(message)) return "لم يتم تأكيد بريدك الإلكتروني بعد. افتح رسالة التأكيد أولًا.";
  if (/password/i.test(message) && /(short|weak|characters)/i.test(message))
    return "كلمة المرور يجب أن تكون 8 أحرف على الأقل.";
  if (/database error saving new user/i.test(message)) return "تعذّر إنشاء الحساب. تأكد أن الدعوة صالحة.";
  if (/rate limit|too many/i.test(message)) return "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.";
  if (/fetch failed|network|econnrefused|failed to fetch|connect/i.test(message))
    return "تعذّر الاتصال بالخادم. تأكد من اتصالك وحاول بعد قليل.";
  if (/invalid.*email|email.*invalid/i.test(message)) return "البريد الإلكتروني غير صالح.";
  return "حدث خطأ. حاول مرة أخرى.";
}

export async function signInWithPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email");
  const password = form.get("password");
  if (!email || typeof password !== "string" || !password) return fail("اكتب البريد الإلكتروني وكلمة المرور.", form);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return fail(arabicAuthError(error.message), form);
  redirect(safeNextPath(form.get("next")) ?? "/auth/continue");
}

export async function sendMagicLink(_prev: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email");
  if (!email) return fail("اكتب البريد الإلكتروني.", form);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  // منقولش إذا كان البريد مسجّل ولا لأ
  if (error && /rate limit|too many/i.test(error.message)) return fail(arabicAuthError(error.message), form);
  return { notice: "إذا كان هذا البريد مسجّلًا، ستصلك رسالة فيها رابط الدخول." };
}

/** تسجيل محفظ جديد: يبدأ بتجربة مجانية 14 يوم (قاعدة البيانات هي اللي بتحدد الدور). */
export async function signUpTeacher(_prev: FormState, form: FormData): Promise<FormState> {
  const fullName = field(form, "full_name");
  const email = field(form, "email");
  const password = form.get("password");
  if (fullName.length < 2) return fail("اكتب اسمك الكامل.", form);
  if (!email || typeof password !== "string") return fail("اكتب البريد الإلكتروني وكلمة المرور.", form);
  if (password.length < 8) return fail("كلمة المرور يجب أن تكون 8 أحرف على الأقل.", form);

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, signup_as: "teacher" } },
  });
  if (error) return fail(arabicAuthError(error.message), form);
  return { notice: `أرسلنا رسالة تأكيد إلى ${email}. افتحها لتفعيل حسابك.` };
}

/** حساب جديد لطالب أو ولي أمر من صفحة الدعوة. الدور بيتحدد من الدعوة نفسها. */
export async function signUpWithInvite(_prev: FormState, form: FormData): Promise<FormState> {
  const code = field(form, "code");
  const fullName = field(form, "full_name");
  const email = field(form, "email");
  const password = form.get("password");
  if (!code) return fail("الدعوة غير صالحة.", form);
  if (fullName.length < 2) return fail("اكتب الاسم الكامل.", form);
  if (!email || typeof password !== "string") return fail("اكتب البريد الإلكتروني وكلمة المرور.", form);
  if (password.length < 8) return fail("كلمة المرور يجب أن تكون 8 أحرف على الأقل.", form);

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, invite_code: code } },
  });
  if (error) return fail(arabicAuthError(error.message), form);
  return { notice: `أرسلنا رسالة تأكيد إلى ${email}. افتحها، وبعدها أكمل قبول الدعوة.` };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
