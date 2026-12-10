import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-3xl font-bold">تطبيق التحفيظ</h1>
      <p className="text-lg leading-relaxed text-muted">
        يسجّل الطالب تسميعه بصوته، ويستمع المحفظ إليه وصفحة المصحف أمامه، ثم يحدد الخطأ على الكلمة
        نفسها ويضيف النطق الصحيح.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/teacher"
          className="rounded-lg bg-primary px-5 py-2.5 font-medium text-background"
        >
          سجّل كمحفظ
        </Link>
        <Link href="/student" className="rounded-lg border border-current px-5 py-2.5 font-medium">
          دخول الطالب
        </Link>
      </div>
      <p className="text-sm text-muted">نسخة تجريبية قيد البناء.</p>
    </main>
  );
}
