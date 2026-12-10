import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const dateFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "long" });
const STATUS = { trial: "تجربة مجانية", active: "اشتراك مفعّل", expired: "الاشتراك منتهٍ" } as const;

export default function TeacherHome() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-10">
      <h1 className="text-2xl font-bold">لوحة المحفظ</h1>
      <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
        <Subscription />
      </Suspense>
      <p className="text-muted">الواجبات والتسميعات ستُضاف في المرحلة القادمة.</p>
      <Link href="/teacher/students" className="self-start rounded-lg bg-primary px-5 py-2.5 font-medium text-background">
        الطلاب والدعوات
      </Link>
    </main>
  );
}

async function Subscription() {
  await connection();
  const me = await requireRole("teacher");
  const supabase = await createClient();
  const { data } = await supabase
    .from("teacher_accounts")
    .select("status, active_until")
    .eq("teacher_id", me.id)
    .maybeSingle();
  if (!data) return null;
  const expired = data.status === "expired" || new Date(data.active_until) <= new Date();
  return (
    <p data-testid="subscription" className="rounded-lg border border-current/15 p-4">
      {expired ? STATUS.expired : STATUS[data.status]}
      {!expired && <> حتى {dateFmt.format(new Date(data.active_until))}</>}
      {expired && <>. تواصل مع الإدارة لتفعيل اشتراكك. ما زلت تستطيع رؤية بياناتك.</>}
    </p>
  );
}
