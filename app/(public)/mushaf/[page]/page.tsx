import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { MushafPageView } from "@/components/mushaf/mushaf-page-view";
import { WordAudioProvider } from "@/components/mushaf/word-audio";
import { MUSHAF_PAGES, parsePageNumber } from "@/lib/quran/keys";
import { getMushafPage } from "@/lib/quran/pages";
import { getPagePlayback } from "@/lib/quran/playback";

export default function MushafRoute({ params }: PageProps<"/mushaf/[page]">) {
  return (
    <main className="flex flex-1 flex-col gap-4 px-4 py-6">
      <Suspense fallback={<p className="text-center text-muted">جارٍ تحميل الصفحة…</p>}>
        {params.then(({ page }) => <MushafPageContent pageParam={page} />)}
      </Suspense>
    </main>
  );
}

async function MushafPageContent({ pageParam }: { pageParam: string }) {
  const pageNumber = parsePageNumber(pageParam);
  if (pageNumber === null) notFound();

  const page = await getMushafPage(pageNumber);
  // روابط الصوت signed وقصيرة العمر، فبتتعمل مع كل طلب
  await connection();
  const playback = await getPagePlayback(page.ayahs);

  return (
    <WordAudioProvider ayahs={playback.ayahs}>
      <nav className="mx-auto flex w-full max-w-2xl items-center justify-between text-sm" aria-label="التنقل بين الصفحات">
        {pageNumber > 1 ? <Link href={`/mushaf/${pageNumber - 1}`}>→ الصفحة السابقة</Link> : <span />}
        <span className="text-muted">صفحة {pageNumber.toLocaleString("ar-EG")}</span>
        {pageNumber < MUSHAF_PAGES ? <Link href={`/mushaf/${pageNumber + 1}`}>الصفحة التالية ←</Link> : <span />}
      </nav>
      <MushafPageView page={page} />
      <p className="mx-auto max-w-2xl text-center text-sm text-muted">
        {playback.reciter
          ? `اضغط على أي كلمة لسماعها بصوت ${playback.reciter.name}.${playback.reciter.licensed ? "" : " (قارئ للتطوير فقط، ورخصة الصوت لم تتأكد بعد)"}`
          : "لا يوجد قارئ متاح حاليًا."}{" "}
        <Link href="/sources" className="underline underline-offset-4">المصادر</Link>
      </p>
    </WordAudioProvider>
  );
}
