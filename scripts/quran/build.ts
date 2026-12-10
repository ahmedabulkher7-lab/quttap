import { createHash } from "node:crypto";
import { isAyahNumberMarker, normalizeForCompare, splitTanzilAyah } from "./text";
import type { ApprovedDifference, QulWord, RawSegment, Sources } from "./types";

export const EXPECTED_SURAHS = 114;
export const EXPECTED_AYAHS = 6236;
export const EXPECTED_PAGES = 604;
export const LINES_PER_PAGE = 15;

export type SurahRow = { id: number; name_ar: string; ayah_count: number; revelation: "meccan" | "medinan" };
export type AyahRow = {
  surah: number; ayah: number; text_uthmani: string;
  page: number; juz: number; hizb: number; rub: number;
};
export type WordRow = { surah: number; ayah: number; position: number; text_uthmani: string; page: number; line: number };
export type SegmentRow = { surah: number; ayah: number; position: number; start_ms: number; end_ms: number };
export type PageLine = {
  line: number; type: "surah_name" | "basmallah" | "ayah"; centered: boolean;
  surah: number | null; first: string | null; last: string | null;
};
export type PageRow = { page: number; lines: PageLine[] };

/** اختلاف لازم إنسان يراجعه، ومن غيره الاستيراد بيقف. */
export type TextDifference = {
  ayah: string;
  tanzil: string;
  qul: string;
  tanzil_sha256: string;
  qul_sha256: string;
  reason: string;
};

export type SegmentExclusion = { ayah: string; reason: string };

export type BuildResult = {
  surahs: SurahRow[];
  ayahs: AyahRow[];
  words: WordRow[];
  pages: PageRow[];
  segments: SegmentRow[];
  /** أخطاء بتوقف الاستيراد. */
  errors: string[];
  /** اختلافات نص مش متراجعة، أو متراجعة والنص اتغير بعدها. */
  unapproved: TextDifference[];
  /** اختلافات اتراجعت واتوافق عليها. */
  approvedUsed: string[];
  /** آيات اتشال منها التوقيت، وبتشتغل كاملة بدل الكلمة. */
  segmentExclusions: SegmentExclusion[];
  stats: Record<string, number>;
};

export const sha256 = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
const key = (s: number, a: number) => `${s}:${a}`;

/** يبني كل صفوف قاعدة البيانات من المصادر، ويجمّع كل الأخطاء بدل ما يقف عند أول واحد. */
export function buildDataset(src: Sources): BuildResult {
  const errors: string[] = [];
  const unapproved: TextDifference[] = [];
  const approvedUsed: string[] = [];
  const segmentExclusions: SegmentExclusion[] = [];

  // ---------- الأعداد ----------
  const ayahCount = src.tanzil.reduce((n, s) => n + s.ayahs.length, 0);
  if (src.tanzil.length !== EXPECTED_SURAHS) errors.push(`Tanzil: ${src.tanzil.length} surahs, expected ${EXPECTED_SURAHS}`);
  if (ayahCount !== EXPECTED_AYAHS) errors.push(`Tanzil: ${ayahCount} ayahs, expected ${EXPECTED_AYAHS}`);
  if (src.meta.surahs.length !== EXPECTED_SURAHS) errors.push(`Tanzil metadata: ${src.meta.surahs.length} surahs`);
  for (const s of src.tanzil) {
    const m = src.meta.surahs[s.index - 1];
    if (!m || m.index !== s.index || m.ayas !== s.ayahs.length) {
      errors.push(`Surah ${s.index}: ayah count differs between Tanzil text and metadata`);
    }
  }

  // ---------- كلمات QUL مجمّعة بالآية ومرتبة بالموضع ----------
  const qulById = new Map<number, QulWord>();
  const qulByAyah = new Map<string, QulWord[]>();
  for (const w of src.qulWords) {
    if (qulById.has(w.id)) errors.push(`QUL: duplicate word id ${w.id}`);
    qulById.set(w.id, w);
    const k = key(w.surah, w.ayah);
    const list = qulByAyah.get(k) ?? [];
    list.push(w);
    qulByAyah.set(k, list);
  }
  for (const list of qulByAyah.values()) list.sort((a, b) => a.word - b.word);
  if (qulByAyah.size !== EXPECTED_AYAHS) errors.push(`QUL words cover ${qulByAyah.size} ayahs, expected ${EXPECTED_AYAHS}`);

  const approvedByAyah = new Map<string, ApprovedDifference>();
  for (const e of src.approved.entries) approvedByAyah.set(e.ayah, e);

  // ---------- مطابقة النص وتقسيم الكلمات ----------
  type WordDraft = { surah: number; ayah: number; position: number; text: string; qulId: number };
  const wordDrafts: WordDraft[] = [];
  const wordCountByAyah = new Map<string, number>();

  for (const s of src.tanzil) {
    for (const a of s.ayahs) {
      const k = key(s.index, a.index);
      const qul = (qulByAyah.get(k) ?? []).filter((w) => !isAyahNumberMarker(w.text));
      const qulJoined = qul.map((w) => w.text).join(" ");
      const tanzilWords = splitTanzilAyah(a.text);

      // أمان: لزق الكلمات لازم يرجّع نص Tanzil بالحرف
      if (tanzilWords.join(" ") !== a.text) {
        errors.push(`${k}: splitting Tanzil text changed it (bug)`);
        continue;
      }
      qul.forEach((w, i) => {
        if (w.word !== i + 1) errors.push(`${k}: QUL word positions are not 1..n`);
      });

      const textEqual = normalizeForCompare(qulJoined) === normalizeForCompare(a.text);
      const wordsEqual =
        textEqual &&
        tanzilWords.length === qul.length &&
        tanzilWords.every((t, i) => normalizeForCompare(t) === normalizeForCompare(qul[i]!.text));

      // الكلمات النهائية: كل موضع QUL قصاده نص من Tanzil
      let mapped: string[] | null = null;
      if (wordsEqual) {
        mapped = tanzilWords;
      } else {
        const diff: TextDifference = {
          ayah: k,
          tanzil: a.text,
          qul: qulJoined,
          tanzil_sha256: sha256(a.text),
          qul_sha256: sha256(qulJoined),
          reason: !textEqual
            ? "text differs"
            : tanzilWords.length !== qul.length
              ? `word count differs (Tanzil ${tanzilWords.length}, QUL ${qul.length})`
              : "word boundaries differ",
        };
        const approval = approvedByAyah.get(k);
        if (
          approval &&
          approval.decision === "tanzil_correct" &&
          approval.tanzil_sha256 === diff.tanzil_sha256 &&
          approval.qul_sha256 === diff.qul_sha256
        ) {
          mapped = applyWordMap(k, tanzilWords, qul.length, approval, errors);
          if (mapped) approvedUsed.push(k);
        } else {
          if (approval?.decision === "tanzil_wrong") {
            errors.push(`${k}: reviewer marked the Tanzil text as wrong; import cannot continue`);
          }
          unapproved.push(diff);
        }
      }
      if (!mapped) continue;

      wordCountByAyah.set(k, mapped.length);
      mapped.forEach((text, i) => {
        wordDrafts.push({ surah: s.index, ayah: a.index, position: i + 1, text, qulId: qul[i]!.id });
      });
    }
  }
  for (const e of src.approved.entries) {
    if (e.decision !== "pending" && !approvedUsed.includes(e.ayah) && !unapproved.some((u) => u.ayah === e.ayah)) {
      errors.push(`${e.ayah}: approved difference no longer occurs (sources changed?) — remove or re-review it`);
    }
  }

  // ---------- الصفحات والسطور من الـ layout ----------
  const placement = new Map<number, { page: number; line: number }>();
  const pageMap = new Map<number, PageLine[]>();
  const locationOf = (id: number | null, dir: 1 | -1, from: number, to: number): string | null => {
    if (id === null) return null;
    for (let i = dir === 1 ? from : to; dir === 1 ? i <= to : i >= from; i += dir) {
      const w = qulById.get(i);
      if (w && !isAyahNumberMarker(w.text)) return `${w.surah}:${w.ayah}:${w.word}`;
    }
    return null;
  };
  for (const l of src.layout) {
    if (l.line < 1 || l.line > LINES_PER_PAGE) errors.push(`Layout page ${l.page}: line ${l.line} out of range`);
    const lines = pageMap.get(l.page) ?? [];
    let first: string | null = null;
    let last: string | null = null;
    if (l.type === "ayah") {
      if (l.firstWordId === null || l.lastWordId === null) {
        errors.push(`Layout page ${l.page} line ${l.line}: ayah line without word range`);
      } else {
        for (let id = l.firstWordId; id <= l.lastWordId; id++) {
          const w = qulById.get(id);
          if (!w) { errors.push(`Layout page ${l.page} line ${l.line}: unknown word id ${id}`); continue; }
          if (isAyahNumberMarker(w.text)) continue;
          if (placement.has(id)) errors.push(`Layout: word id ${id} placed twice`);
          placement.set(id, { page: l.page, line: l.line });
        }
        first = locationOf(l.firstWordId, 1, l.firstWordId, l.lastWordId);
        last = locationOf(l.lastWordId, -1, l.firstWordId, l.lastWordId);
      }
    }
    lines.push({ line: l.line, type: l.type, centered: l.centered, surah: l.surah, first, last });
    pageMap.set(l.page, lines);
  }
  if (pageMap.size !== EXPECTED_PAGES) errors.push(`Layout has ${pageMap.size} pages, expected ${EXPECTED_PAGES}`);

  const words: WordRow[] = [];
  for (const d of wordDrafts) {
    const p = placement.get(d.qulId);
    if (!p) { errors.push(`${d.surah}:${d.ayah}:${d.position}: word not placed on any page/line`); continue; }
    words.push({ surah: d.surah, ayah: d.ayah, position: d.position, text_uthmani: d.text, page: p.page, line: p.line });
  }
  const expectedPlaced = src.qulWords.filter((w) => !isAyahNumberMarker(w.text)).length;
  if (placement.size !== expectedPlaced) errors.push(`Layout places ${placement.size} words, QUL has ${expectedPlaced}`);

  const pages: PageRow[] = [...pageMap.entries()]
    .sort(([a], [b]) => a - b)
    .map(([page, lines]) => ({ page, lines: lines.sort((a, b) => a.line - b.line) }));

  // ---------- السور والآيات (الجزء والحزب والربع من Tanzil، والصفحة من الـ layout) ----------
  const surahs: SurahRow[] = src.meta.surahs.map((m) => ({
    id: m.index,
    name_ar: m.name,
    ayah_count: m.ayas,
    revelation: m.type === "Meccan" ? "meccan" : "medinan",
  }));

  const firstWordPage = new Map<string, number>();
  for (const w of words) {
    const k = key(w.surah, w.ayah);
    if (w.position === 1) firstWordPage.set(k, w.page);
  }
  const ordinal = (s: number, a: number) => s * 1000 + a;
  const lastStartAtOrBefore = (starts: { index: number; sura: number; aya: number }[], s: number, a: number) => {
    let found = 0;
    for (const st of starts) if (ordinal(st.sura, st.aya) <= ordinal(s, a)) found = st.index;
    return found;
  };
  const ayahs: AyahRow[] = [];
  for (const s of src.tanzil) {
    for (const a of s.ayahs) {
      const k = key(s.index, a.index);
      const page = firstWordPage.get(k);
      if (page === undefined) continue; // اتسجل خطأ فوق
      const quarter = lastStartAtOrBefore(src.meta.quarterStarts, s.index, a.index);
      ayahs.push({
        surah: s.index,
        ayah: a.index,
        text_uthmani: a.text,
        page,
        juz: lastStartAtOrBefore(src.meta.juzStarts, s.index, a.index),
        hizb: Math.ceil(quarter / 4),
        rub: ((quarter - 1) % 4) + 1,
      });
    }
  }
  // تحقق: أول كلمة في كل صفحة من الـ layout تابعة للآية اللي Tanzil بيقول إن الصفحة بتبدأ بيها
  // (الآية ممكن تكون بدأت في آخر الصفحة اللي قبلها)
  for (const ps of src.meta.pageStarts) {
    const firstKey = pages[ps.index - 1]?.lines.find((l) => l.first !== null)?.first;
    const firstAyah = firstKey?.split(":").slice(0, 2).join(":");
    if (firstAyah !== key(ps.sura, ps.aya)) {
      errors.push(`Page ${ps.index}: Tanzil says it starts in ${ps.sura}:${ps.aya}, layout's first word is ${firstKey}`);
    }
  }

  // ---------- توقيت الكلمات ----------
  const segments: SegmentRow[] = [];
  let repeatedSkipped = 0;
  for (const r of src.recitation) {
    const k = key(r.surah, r.ayah);
    const n = wordCountByAyah.get(k);
    if (n === undefined) continue;
    const check = checkSegments(r.segments, n);
    if (!check.ok) { segmentExclusions.push({ ayah: k, reason: check.reason }); continue; }
    const seen = new Set<number>();
    for (const [position, start, end] of r.segments!) {
      if (seen.has(position)) { repeatedSkipped++; continue; }
      seen.add(position);
      segments.push({ surah: r.surah, ayah: r.ayah, position, start_ms: start, end_ms: end });
    }
  }
  if (src.recitation.length !== EXPECTED_AYAHS) errors.push(`Recitation has ${src.recitation.length} ayahs, expected ${EXPECTED_AYAHS}`);

  return {
    surahs, ayahs, words, pages, segments, errors, unapproved, approvedUsed, segmentExclusions,
    stats: {
      surahs: surahs.length,
      ayahs: ayahs.length,
      words: words.length,
      pages: pages.length,
      segments: segments.length,
      segmentAyahsExcluded: segmentExclusions.length,
      repeatedSegmentsSkipped: repeatedSkipped,
    },
  };
}

function applyWordMap(
  k: string, tanzilWords: string[], qulCount: number, approval: ApprovedDifference, errors: string[],
): string[] | null {
  if (!approval.word_map) {
    if (tanzilWords.length !== qulCount) {
      errors.push(`${k}: approved, but word counts differ and no word_map was given`);
      return null;
    }
    return tanzilWords;
  }
  const used: number[] = [];
  const out: string[] = [];
  for (let pos = 1; pos <= qulCount; pos++) {
    const m = approval.word_map.find((x) => x.qul_position === pos);
    const idx = m ? m.tanzil_words : [used.length === 0 ? 1 : Math.max(...used) + 1];
    const parts = idx.map((i) => tanzilWords[i - 1]);
    if (parts.some((p) => p === undefined)) { errors.push(`${k}: word_map points outside the Tanzil words`); return null; }
    used.push(...idx);
    out.push(parts.join(" "));
  }
  const expected = tanzilWords.map((_, i) => i + 1);
  if (used.join(",") !== expected.join(",")) {
    errors.push(`${k}: word_map must use every Tanzil word exactly once, in order`);
    return null;
  }
  return out;
}

/** التوقيت بيتقبل بس لو كل موضع من 1 لـ n موجود، ومفيش موضع برا الآية، والأوقات سليمة. */
export function checkSegments(segs: RawSegment[] | null, wordCount: number): { ok: true } | { ok: false; reason: string } {
  if (!segs || segs.length === 0) return { ok: false, reason: "no segments" };
  const positions = new Set<number>();
  let prevStart = -1;
  for (const [p, start, end] of segs) {
    if (!Number.isInteger(p) || p < 1 || p > wordCount) {
      return { ok: false, reason: `position ${p} outside 1..${wordCount} (word numbering differs)` };
    }
    if (!(end > start) || start < 0) return { ok: false, reason: `bad timing at position ${p}` };
    if (start < prevStart) return { ok: false, reason: "segments not in time order" };
    prevStart = start;
    positions.add(p);
  }
  for (let i = 1; i <= wordCount; i++) if (!positions.has(i)) return { ok: false, reason: `position ${i} has no timing` };
  return { ok: true };
}
