import { connection } from "next/server";
import { Suspense } from "react";
import { listReciterSources } from "@/lib/quran/playback";

export const metadata = { title: "المصادر والرخص" };

export default function SourcesPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-12 leading-relaxed">
      <h1 className="text-2xl font-bold">المصادر والرخص</h1>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">نص القرآن الكريم</h2>
        <p>
          نص المصحف (الرسم العثماني، رواية حفص) مأخوذ من{" "}
          <a href="https://tanzil.net" className="text-primary underline underline-offset-4">مشروع تنزيل (Tanzil)</a>{" "}
          كما هو دون أي تعديل.
        </p>
        <p dir="ltr" className="rounded bg-current/5 p-3 text-start font-mono text-sm">
          Tanzil Quran Text (Uthmani, Version 1.1)
          <br />
          Copyright (C) 2007-2026 Tanzil Project
          <br />
          License: Creative Commons Attribution 3.0
          <br />
          Source: <a href="https://tanzil.net" className="underline">tanzil.net</a>
        </p>
        <p>بيانات السور والأجزاء والأحزاب من بيانات تنزيل الوصفية (رخصة CC BY).</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">ترقيم الكلمات وتخطيط الصفحات وتوقيت التلاوة</h2>
        <p>
          ترقيم الكلمات، وتخطيط صفحات مصحف مجمع الملك فهد (طبعة 1405هـ، 15 سطرًا)، وتوقيت الكلمات في التلاوة
          مأخوذة من{" "}
          <a href="https://qul.tarteel.ai" className="text-primary underline underline-offset-4">
            المكتبة القرآنية الشاملة (QUL)
          </a>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">خط المصحف</h2>
        <p>
          النص القرآني معروض بخط{" "}
          <a href="https://github.com/aliftype/amiri" className="text-primary underline underline-offset-4">
            Amiri Quran
          </a>{" "}
          (الإصدار 1.003) من مشروع أميري، برخصة{" "}
          <a href="/fonts/amiri-quran/OFL.txt" className="text-primary underline underline-offset-4">
            SIL Open Font License 1.1
          </a>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">أصوات القراء</h2>
        <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
          <ReciterList />
        </Suspense>
      </section>
    </main>
  );
}

async function ReciterList() {
  await connection();
  const reciters = await listReciterSources();
  if (reciters.length === 0) return <p className="text-muted">لا يوجد قراء متاحون حاليًا.</p>;
  return (
    <ul className="list-disc space-y-2 ps-6">
      {reciters.map((r) => (
        <li key={r.id}>
          <span className="font-medium">{r.name_ar}</span>: {r.source}. الرخصة: {r.license}
          {!r.enabled && " (للتطوير فقط، لا يظهر للمستخدمين)"}
        </li>
      ))}
    </ul>
  );
}
