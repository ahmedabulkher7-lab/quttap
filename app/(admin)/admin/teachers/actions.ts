"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** تفعيل اشتراك محفظ لحد تاريخ (RLS بتسمح للأدمن بس). */
export async function activateTeacher(form: FormData) {
  await requireRole("admin");
  const teacherId = form.get("teacher_id");
  const until = form.get("until");
  if (typeof teacherId !== "string" || typeof until !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(until)) {
    throw new Error("بيانات غير صالحة.");
  }
  // نهاية اليوم المختار بتوقيت القاهرة
  const activeUntil = new Date(`${until}T23:59:59+02:00`);
  if (activeUntil <= new Date()) throw new Error("اختر تاريخًا في المستقبل.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("teacher_accounts")
    .update({ status: "active", plan: "manual", active_until: activeUntil.toISOString(), updated_at: new Date().toISOString() })
    .eq("teacher_id", teacherId);
  if (error) throw new Error("تعذّر التفعيل.");
  revalidatePath("/admin/teachers");
}
