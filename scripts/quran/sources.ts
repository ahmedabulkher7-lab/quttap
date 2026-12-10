import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  ApprovedDifferencesFile, LayoutLine, QulWord, RawSegment, RecitationAyah, Sources, TanzilMeta, TanzilSurah,
} from "./types";

export const ROOT = path.resolve(import.meta.dirname, "..", "..");
export const RAW = path.join(ROOT, "data", "raw");

/** الملفات اللي السكربت بيقراها (موثقة في data/raw/SOURCES.md). */
export const FILES = {
  tanzilText: path.join(RAW, "tanzil", "quran-uthmani-tatweel.xml"),
  tanzilMeta: path.join(RAW, "tanzil", "quran-data.xml"),
  qulWords: path.join(RAW, "qul", "1748435129-caz7w-uthmani.json", "uthmani.json"),
  qulLayout: path.join(RAW, "qul", "1748288147-1ggpu-qpc-v1-15-lines.db", "qpc-v1-15-lines.db"),
  husary: path.join(
    RAW, "qul", "1748327518-ii4rg-ayah-recitation-mahmoud-khalil-al-husary-murattal-hafs-957.json",
    "ayah-recitation-mahmoud-khalil-al-husary-murattal-hafs-957.json",
  ),
  approved: path.join(ROOT, "data", "review", "approved-differences.json"),
} as const;

const XML_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decodeXml = (s: string) => s.replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) => XML_ENTITIES[e] ?? _);

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/(\w+)="([^"]*)"/g)) out[m[1]!] = decodeXml(m[2]!);
  return out;
}

const int = (v: string | undefined, what: string): number => {
  const n = Number(v);
  if (!Number.isInteger(n)) throw new Error(`Expected integer for ${what}, got ${v}`);
  return n;
};

export function parseTanzilText(xml: string): TanzilSurah[] {
  const surahs: TanzilSurah[] = [];
  for (const m of xml.matchAll(/<sura\b([^>]*)>([\s\S]*?)<\/sura>/g)) {
    const a = attrs(m[1]!);
    const ayahs = [...m[2]!.matchAll(/<aya\b([^>]*?)\/?>/g)].map((x) => {
      const aa = attrs(x[1]!);
      if (aa.text === undefined) throw new Error(`Aya without text in sura ${a.index}`);
      return { index: int(aa.index, "aya index"), text: aa.text };
    });
    surahs.push({ index: int(a.index, "sura index"), name: a.name ?? "", ayahs });
  }
  return surahs;
}

export function parseTanzilMeta(xml: string): TanzilMeta {
  const section = (name: string) => xml.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? "";
  const starts = (body: string, tag: string) =>
    [...body.matchAll(new RegExp(`<${tag}\\b([^>]*)/>`, "g"))].map((m) => {
      const a = attrs(m[1]!);
      return { index: int(a.index, `${tag} index`), sura: int(a.sura, `${tag} sura`), aya: int(a.aya, `${tag} aya`) };
    });
  const surahs: TanzilMeta["surahs"] = [...section("suras").matchAll(/<sura\b([^>]*)\/>/g)].map((m) => {
    const a = attrs(m[1]!);
    const type = a.type;
    if (type !== "Meccan" && type !== "Medinan") throw new Error(`Unknown surah type ${type}`);
    return { index: int(a.index, "sura index"), ayas: int(a.ayas, "ayas"), name: a.name ?? "", type };
  });
  return {
    surahs,
    juzStarts: starts(section("juzs"), "juz"),
    quarterStarts: starts(section("hizbs"), "quarter"),
    pageStarts: starts(section("pages"), "page"),
  };
}

type QulWordJson = { id: number; surah: string; ayah: string; word: string; location: string; text: string };

export function parseQulWords(json: string): QulWord[] {
  const data = JSON.parse(json) as Record<string, QulWordJson>;
  return Object.values(data).map((w) => {
    const word = { id: w.id, surah: int(w.surah, "surah"), ayah: int(w.ayah, "ayah"), word: int(w.word, "word"), text: w.text };
    if (w.location !== `${word.surah}:${word.ayah}:${word.word}`) throw new Error(`QUL word ${w.id}: location mismatch`);
    return word;
  });
}

type LayoutRow = {
  page_number: number; line_number: number; line_type: string; is_centered: number;
  first_word_id: number | string; last_word_id: number | string; surah_number: number | string;
};

export function readLayout(file: string): LayoutLine[] {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db.prepare("select * from pages order by page_number, line_number").all() as unknown as LayoutRow[];
    const opt = (v: number | string) => (v === "" || v === null ? null : Number(v));
    return rows.map((r) => {
      if (r.line_type !== "surah_name" && r.line_type !== "basmallah" && r.line_type !== "ayah") {
        throw new Error(`Unknown line type ${r.line_type}`);
      }
      return {
        page: r.page_number, line: r.line_number, type: r.line_type, centered: r.is_centered === 1,
        firstWordId: opt(r.first_word_id), lastWordId: opt(r.last_word_id), surah: opt(r.surah_number),
      };
    });
  } finally {
    db.close();
  }
}

type RecitationJson = { surah_number: number; ayah_number: number; audio_url: string; segments: RawSegment[] | null };

export function parseRecitation(json: string): RecitationAyah[] {
  const data = JSON.parse(json) as Record<string, RecitationJson>;
  return Object.values(data).map((r) => ({
    surah: r.surah_number, ayah: r.ayah_number, audioUrl: r.audio_url, segments: r.segments,
  }));
}

export function loadSources(): Sources {
  for (const [name, file] of Object.entries(FILES)) {
    if (name !== "approved" && !fs.existsSync(file)) {
      throw new Error(`Missing source file (${name}): ${file}\nSee data/raw/SOURCES.md`);
    }
  }
  const read = (f: string) => fs.readFileSync(f, "utf8");
  const approved: ApprovedDifferencesFile = fs.existsSync(FILES.approved)
    ? (JSON.parse(read(FILES.approved)) as ApprovedDifferencesFile)
    : { reviewed_against: "", entries: [] };
  return {
    tanzil: parseTanzilText(read(FILES.tanzilText)),
    meta: parseTanzilMeta(read(FILES.tanzilMeta)),
    qulWords: parseQulWords(read(FILES.qulWords)),
    layout: readLayout(FILES.qulLayout),
    recitation: parseRecitation(read(FILES.husary)),
    approved,
  };
}
