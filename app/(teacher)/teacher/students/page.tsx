import { connection } from "next/server";
import { Suspense } from "react";
import { CopyLink } from "@/components/copy-link";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createParentInvite, createStudentInvite, removeStudent, revokeInvite } from "./actions";

export const metadata = { title: "الطلاب" };

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });

export default function StudentsPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-10">
      <h1 className="text-2xl font-bold">الطلاب</h1>
      <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
        <StudentsContent />
      </Suspense>
    </main>
  );
}

async function StudentsContent() {
  await connection();
  const me = await requireRole("teacher");
  const supabase = await createClient();

  const [links, parents, invites] = await Promise.all([
    supabase
      .from("teacher_students")
      .select("student_id, status, joined_at, removed_at, student:profiles!teacher_students_student_id_fkey(full_name, is_minor)")
      .eq("teacher_id", me.id)
      .order("joined_at"),
    supabase.from("parent_links").select("student_id, parent:profiles!parent_links_parent_id_fkey(full_name)"),
    supabase
      .from("invites")
      .select("id, code, kind, student_id, student_is_minor, expires_at")
      .eq("teacher_id", me.id)
      .is("used_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }),
  ]);
  if (links.error || parents.error || invites.error) throw new Error("تعذّر تحميل الطلاب.");

  const parentsOf = new Map<string, string[]>();
  for (const p of parents.data) {
    if (p.parent) parentsOf.set(p.student_id, [...(parentsOf.get(p.student_id) ?? []), p.parent.full_name]);
  }
  const nameOf = new Map(links.data.map((l) => [l.student_id, l.student?.full_name ?? ""]));
  const active = links.data.filter((l) => l.status === "active");
  const removed = links.data.filter((l) => l.status === "removed");

  return (
    <>
      <section className="flex flex-col gap-3 rounded-lg border border-current/15 p-5">
        <h2 className="text-lg font-bold">دعوة طالب</h2>
        <form action={createStudentInvite} className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="minor" className="size-4" />
            الطالب قاصر (لن يستطيع إرسال تسجيل قبل موافقة ولي الأمر)
          </label>
          <button type="submit" className="rounded-lg bg-primary px-4 py-2 font-medium text-background">
            إنشاء دعوة طالب
          </button>
        </form>
      </section>

      {invites.data.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">دعوات لم تُستخدم بعد</h2>
          <ul className="flex flex-col gap-3">
            {invites.data.map((inv) => (
              <li key={inv.id} data-testid="pending-invite" className="flex flex-col gap-1 rounded-lg border border-current/15 p-3">
                <span>
                  {inv.kind === "student"
                    ? `دعوة طالب${inv.student_is_minor ? " (قاصر)" : ""}`
                    : `دعوة ولي أمر للطالب ${nameOf.get(inv.student_id ?? "") ?? ""}`}
                  <span className="text-sm text-muted"> · صالحة حتى {dateFmt.format(new Date(inv.expires_at))}</span>
                </span>
                <span className="text-sm">
                  الكود: <code dir="ltr" data-testid="invite-code">{inv.code}</code>
                </span>
                <CopyLink path={`/join/${inv.code}`} label="نسخ رابط الدعوة" />
                <form action={revokeInvite}>
                  <input type="hidden" name="invite_id" value={inv.id} />
                  <button type="submit" className="text-sm text-red-700 underline underline-offset-4 dark:text-red-400">
                    إلغاء الدعوة
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">طلابي ({active.length})</h2>
        {active.length === 0 ? (
          <p className="text-muted">لا يوجد طلاب بعد. أنشئ دعوة وأرسل رابطها للطالب.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {active.map((l) => (
              <li key={l.student_id} data-testid="student-row" className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-current/15 p-3">
                <span className="font-medium">
                  {l.student?.full_name}
                  {l.student?.is_minor && <span className="text-sm text-muted"> (قاصر)</span>}
                </span>
                <span className="text-sm text-muted">
                  ولي الأمر: {parentsOf.get(l.student_id)?.join("، ") ?? "لم ينضم بعد"}
                </span>
                <div className="ms-auto flex flex-wrap items-center gap-4">
                  <form action={createParentInvite}>
                    <input type="hidden" name="student_id" value={l.student_id} />
                    <button type="submit" className="text-sm text-primary underline underline-offset-4">
                      دعوة ولي أمر
                    </button>
                  </form>
                  <details>
                    <summary className="cursor-pointer text-sm text-red-700 dark:text-red-400">إزالة الطالب</summary>
                    <form action={removeStudent} className="mt-2 flex flex-col gap-2 text-sm">
                      <p>سيبقى تاريخ الطالب ظاهرًا لك للقراءة فقط، ولن تستطيع إعطاءه واجبات جديدة.</p>
                      <input type="hidden" name="student_id" value={l.student_id} />
                      <button type="submit" className="self-start rounded border border-red-700 px-3 py-1 text-red-700 dark:border-red-400 dark:text-red-400">
                        تأكيد إزالة {l.student?.full_name}
                      </button>
                    </form>
                  </details>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {removed.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-muted">طلاب سابقون</h2>
          <ul className="list-disc ps-6 text-muted">
            {removed.map((l) => (
              <li key={l.student_id}>
                {l.student?.full_name} · أُزيل في {dateFmt.format(new Date(l.removed_at ?? l.joined_at))}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
