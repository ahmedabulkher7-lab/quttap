import "server-only";
import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { ayahKey, wordKey } from "./keys";

export type MushafWord = {
  key: string;
  surah: number;
  ayah: number;
  position: number;
  text: string;
  /** رقم الآية لو الكلمة دي آخر كلمة فيها، وإلا null. */
  ayahEnd: number | null;
};

export type MushafLine =
  | { line: number; type: "surah_name"; centered: boolean; surah: number; surahName: string }
  | { line: number; type: "basmallah"; centered: boolean; text: string }
  | { line: number; type: "ayah"; centered: boolean; words: MushafWord[] };

export type MushafPage = { page: number; lines: MushafLine[]; ayahs: string[] };

type StoredLine = {
  line: number;
  type: "surah_name" | "basmallah" | "ayah";
  centered: boolean;
  surah: number | null;
  first: string | null;
  last: string | null;
};

/**
 * صفحة المصحف بكلماتها، من قاعدة البيانات بس (ممنوع أي نص مكتوب بإيد).
 * نص القرآن مبيتغيرش، فالنتيجة بتتخزن في الكاش.
 */
export async function getMushafPage(page: number): Promise<MushafPage> {
  "use cache";
  cacheLife("max");

  const db = createPublicClient().schema("quran");
  const [pageRes, wordsRes, nextRes] = await Promise.all([
    db.from("mushaf_pages").select("lines").eq("page", page).single(),
    db.from("words").select("surah, ayah, position, text_uthmani, line")
      .eq("page", page).order("surah").order("ayah").order("position"),
    db.from("words").select("position").eq("page", page + 1)
      .order("surah").order("ayah").order("position").limit(1),
  ]);
  if (pageRes.error) throw new Error(`mushaf_pages ${page}: ${pageRes.error.message}`);
  if (wordsRes.error) throw new Error(`words on page ${page}: ${wordsRes.error.message}`);
  if (nextRes.error) throw new Error(`words on page ${page + 1}: ${nextRes.error.message}`);

  const stored = pageRes.data.lines as unknown as StoredLine[];
  const rows = wordsRes.data;
  const nextStartsAyah = nextRes.data.length === 0 || nextRes.data[0]!.position === 1;

  const surahIds = stored.filter((l) => l.type === "surah_name" && l.surah !== null).map((l) => l.surah!);
  const needsBasmallah = stored.some((l) => l.type === "basmallah");
  const [surahsRes, basmallahRes] = await Promise.all([
    surahIds.length
      ? db.from("surahs").select("id, name_ar").in("id", surahIds)
      : Promise.resolve({ data: [] as { id: number; name_ar: string }[], error: null }),
    // البسملة في أول السور: نصها من Tanzil (الآية 1:1) زي ما هو
    needsBasmallah
      ? db.from("ayahs").select("text_uthmani").eq("surah", 1).eq("ayah", 1).single()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (surahsRes.error) throw new Error(`surahs: ${surahsRes.error.message}`);
  if (basmallahRes.error) throw new Error(`basmallah: ${basmallahRes.error.message}`);
  const surahName = new Map(surahsRes.data.map((s) => [s.id, s.name_ar]));

  const words: (MushafWord & { line: number })[] = rows.map((w, i) => {
    const next = rows[i + 1];
    const isLast = next ? next.position === 1 : nextStartsAyah;
    return {
      key: wordKey(w), surah: w.surah, ayah: w.ayah, position: w.position,
      text: w.text_uthmani, line: w.line, ayahEnd: isLast ? w.ayah : null,
    };
  });

  const lines: MushafLine[] = stored.map((l) => {
    if (l.type === "surah_name") {
      return { line: l.line, type: "surah_name", centered: true, surah: l.surah!, surahName: surahName.get(l.surah!) ?? "" };
    }
    if (l.type === "basmallah") {
      return { line: l.line, type: "basmallah", centered: true, text: basmallahRes.data?.text_uthmani ?? "" };
    }
    return {
      line: l.line, type: "ayah", centered: l.centered,
      words: words
        .filter((w) => w.line === l.line)
        .map((w) => ({ key: w.key, surah: w.surah, ayah: w.ayah, position: w.position, text: w.text, ayahEnd: w.ayahEnd })),
    };
  });

  const ayahs = [...new Set(rows.map((w) => ayahKey(w)))];
  return { page, lines, ayahs };
}
