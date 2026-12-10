import { connection } from "next/server";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default function ParentHome() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-10">
      <h1 className="text-2xl font-bold">صفحة ولي الأمر</h1>
      <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
        <Children />
      </Suspense>
      <p className="text-muted">الواجبات والتسميعات والتقدم ستظهر هنا في المراحل القادمة.</p>
    </main>
  );
}

async function Children() {
  await connection();
  const me = await requireRole("parent");
  const supabase = await createClient();
  const [children, teachers] = await Promise.all([
    supabase
      .from("parent_links")
      .select("student_id, student:profiles!parent_links_student_id_fkey(full_name)")
      .eq("parent_id", me.id),
    supabase
      .from("teacher_students")
      .select("student_id, teacher:profiles!teacher_students_teacher_id_fkey(full_name)")
      .eq("status", "active"),
  ]);
  const teachersOf = new Map<string, string[]>();
  for (const t of teachers.data ?? []) {
    if (t.teacher) teachersOf.set(t.student_id, [...(teachersOf.get(t.student_id) ?? []), t.teacher.full_name]);
  }
  return (
    <ul data-testid="my-children" className="flex flex-col gap-3">
      {(children.data ?? []).map((c) => (
        <li key={c.student_id} className="rounded-lg border border-current/15 p-4">
          <p className="font-medium">{c.student?.full_name}</p>
          <p className="text-sm text-muted">المحفظ: {teachersOf.get(c.student_id)?.join("، ") ?? "—"}</p>
        </li>
      ))}
    </ul>
  );
}
