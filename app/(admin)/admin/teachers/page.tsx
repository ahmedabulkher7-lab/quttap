import { connection } from "next/server";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { activateTeacher } from "./actions";

export const metadata = { title: "المحفظون" };

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });
const STATUS = { trial: "تجربة", active: "مفعّل", expired: "منتهٍ" } as const;

export default function AdminTeachersPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-10">
      <h1 className="text-2xl font-bold">المحفظون</h1>
      <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
        <TeachersTable />
      </Suspense>
    </main>
  );
}

async function TeachersTable() {
  await connection();
  await requireRole("admin");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teacher_accounts")
    .select("teacher_id, status, active_until, teacher:profiles!teacher_accounts_teacher_id_fkey(full_name, created_at)")
    .order("active_until");
  if (error) throw new Error("تعذّر تحميل المحفظين.");
  const now = new Date();

  if (data.length === 0) return <p className="text-muted">لا يوجد محفظون بعد.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-start">
        <thead className="border-b border-current/20 text-sm text-muted">
          <tr>
            <th className="py-2 text-start font-medium">المحفظ</th>
            <th className="py-2 text-start font-medium">الحالة</th>
            <th className="py-2 text-start font-medium">حتى</th>
            <th className="py-2 text-start font-medium">تفعيل لحد تاريخ</th>
          </tr>
        </thead>
        <tbody>
          {data.map((t) => {
            const expired = t.status === "expired" || new Date(t.active_until) <= now;
            return (
              <tr key={t.teacher_id} data-testid="teacher-row" className="border-b border-current/10">
                <td className="py-3">{t.teacher?.full_name}</td>
                <td className="py-3">{expired ? STATUS.expired : STATUS[t.status]}</td>
                <td className="py-3 text-sm">{dateFmt.format(new Date(t.active_until))}</td>
                <td className="py-3">
                  <form action={activateTeacher} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="teacher_id" value={t.teacher_id} />
                    <label className="sr-only" htmlFor={`until-${t.teacher_id}`}>
                      تاريخ نهاية الاشتراك
                    </label>
                    <input
                      id={`until-${t.teacher_id}`}
                      type="date"
                      name="until"
                      required
                      className="rounded border border-current/25 bg-transparent px-2 py-1"
                    />
                    <button type="submit" className="rounded bg-primary px-3 py-1 text-sm font-medium text-background">
                      تفعيل
                    </button>
                  </form>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
