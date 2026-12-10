import { connection } from "next/server";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default function StudentHome() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-10">
      <h1 className="text-2xl font-bold">صفحة الطالب</h1>
      <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
        <MyTeachers />
      </Suspense>
      <p className="text-muted">الواجبات والتسجيل ستُضاف في المرحلة القادمة.</p>
    </main>
  );
}

async function MyTeachers() {
  await connection();
  const me = await requireRole("student");
  const supabase = await createClient();
  const [teachers, parents] = await Promise.all([
    supabase
      .from("teacher_students")
      .select("teacher_id, teacher:profiles!teacher_students_teacher_id_fkey(full_name)")
      .eq("student_id", me.id)
      .eq("status", "active"),
    supabase.from("parent_links").select("parent_id").eq("student_id", me.id),
  ]);
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">محفظوك</h2>
      <ul data-testid="my-teachers" className="list-disc ps-6">
        {(teachers.data ?? []).map((t) => (
          <li key={t.teacher_id}>{t.teacher?.full_name}</li>
        ))}
      </ul>
      {me.isMinor && (parents.data ?? []).length === 0 && (
        <p className="rounded-lg border border-amber-600/40 p-3 leading-relaxed">
          لأنك قاصر، تحتاج موافقة ولي أمرك قبل إرسال التسميع. اطلب من المحفظ رابط دعوة لولي أمرك.
        </p>
      )}
    </section>
  );
}
