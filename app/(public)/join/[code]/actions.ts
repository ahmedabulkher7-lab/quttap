"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/app/auth/actions";
import { getSessionProfile, ROLE_HOME } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const REDEEM_ERRORS: Record<string, string> = {
  invalid_invite: "الدعوة غير صالحة أو انتهت صلاحيتها. اطلب دعوة جديدة من المحفظ.",
  invite_used: "هذه الدعوة استُخدمت من قبل.",
  wrong_role: "هذه الدعوة لنوع حساب مختلف عن حسابك.",
  consent_required: "يجب الموافقة على تسجيل صوت الطالب لإكمال الانضمام.",
  not_authenticated: "سجّل الدخول أولًا.",
};

export async function acceptInvite(_prev: FormState, form: FormData): Promise<FormState> {
  const code = form.get("code");
  if (typeof code !== "string" || !code) return { error: REDEEM_ERRORS.invalid_invite };

  const supabase = await createClient();
  const { error } = await supabase.rpc("redeem_invite", {
    p_code: code,
    p_parent_consent: form.get("consent") === "on",
  });
  if (error) {
    if (/fetch failed|network|connect/i.test(error.message)) return { error: "تعذّر الاتصال بالخادم. حاول بعد قليل." };
    const key = Object.keys(REDEEM_ERRORS).find((k) => error.message.includes(k));
    return { error: key ? REDEEM_ERRORS[key] : "تعذّر قبول الدعوة. حاول مرة أخرى." };
  }

  const me = await getSessionProfile();
  redirect(me ? ROLE_HOME[me.role] : "/auth/continue");
}
