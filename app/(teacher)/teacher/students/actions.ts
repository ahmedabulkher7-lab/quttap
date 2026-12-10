"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const PAGE = "/teacher/students";

// الصلاحيات الحقيقية في RLS؛ requireRole هنا بس عشان الرسايل تبقى واضحة.

export async function createStudentInvite(form: FormData) {
  await requireRole("teacher");
  const supabase = await createClient();
  const { error } = await supabase
    .from("invites")
    .insert({ kind: "student", student_is_minor: form.get("minor") === "on" });
  if (error) throw new Error("تعذّر إنشاء الدعوة.");
  revalidatePath(PAGE);
}

export async function createParentInvite(form: FormData) {
  await requireRole("teacher");
  const studentId = form.get("student_id");
  if (typeof studentId !== "string") throw new Error("طالب غير معروف.");
  const supabase = await createClient();
  const { error } = await supabase.from("invites").insert({ kind: "parent", student_id: studentId });
  if (error) throw new Error("تعذّر إنشاء دعوة ولي الأمر.");
  revalidatePath(PAGE);
}

export async function revokeInvite(form: FormData) {
  await requireRole("teacher");
  const id = form.get("invite_id");
  if (typeof id !== "string") return;
  const supabase = await createClient();
  await supabase.from("invites").update({ revoked_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(PAGE);
}

export async function removeStudent(form: FormData) {
  const me = await requireRole("teacher");
  const studentId = form.get("student_id");
  if (typeof studentId !== "string") return;
  const supabase = await createClient();
  await supabase
    .from("teacher_students")
    .update({ status: "removed", removed_at: new Date().toISOString() })
    .eq("teacher_id", me.id)
    .eq("student_id", studentId);
  revalidatePath(PAGE);
}
