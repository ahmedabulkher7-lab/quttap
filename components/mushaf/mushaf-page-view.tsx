import type { MushafLine, MushafPage } from "@/lib/quran/pages";
import { PlayableWord } from "./word-audio";

const arabicNumber = (n: number) => n.toLocaleString("ar-EG", { useGrouping: false });

function Line({ line }: { line: MushafLine }) {
  if (line.type === "surah_name") {
    return (
      <div data-line={line.line} className="my-1 rounded border border-current/20 py-1 text-center text-lg font-bold">
        سورة {line.surahName}
      </div>
    );
  }
  if (line.type === "basmallah") {
    return (
      <div data-line={line.line} className="font-quran text-center">
        {line.text}
      </div>
    );
  }
  return (
    <div
      data-line={line.line}
      className={`font-quran flex flex-wrap items-baseline gap-x-1.5 ${line.centered ? "justify-center" : "justify-between"}`}
    >
      {line.words.map((w) => (
        <span key={w.key} className="inline-flex items-baseline gap-1.5">
          <PlayableWord wordKey={w.key} ayahKey={`${w.surah}:${w.ayah}`} text={w.text} />
          {w.ayahEnd !== null && (
            <span className="text-primary" aria-label={`نهاية الآية ${w.ayahEnd}`}>
              ﴿{arabicNumber(w.ayahEnd)}﴾
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

/** صفحة المصحف: السطور زي الطبعة، وكل كلمة زرار بيشغّل نطقها. */
export function MushafPageView({ page }: { page: MushafPage }) {
  return (
    <article
      lang="ar"
      data-testid="mushaf-page"
      data-page={page.page}
      className="mushaf-text mx-auto w-full max-w-2xl space-y-1 rounded-lg border border-current/15 px-4 py-6 text-2xl leading-loose sm:px-8"
    >
      {page.lines.map((l) => (
        <Line key={l.line} line={l} />
      ))}
    </article>
  );
}
