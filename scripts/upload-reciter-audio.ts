/**
 * npm run quran:audio -- --pages 1,2,604
 *
 * ينزّل ملفات آيات الصفحات المطلوبة بصوت قارئ التطوير (من audio_url في ملف QUL)
 * لـ data/raw/audio/<reciter>/ ويرفعها على bucket "reciter-audio" (خاص) في Supabase المحلي.
 * QUL بيطلب إن الملفات تترفع عندنا ومنربطش على الـ CDN بتاعهم وقت التشغيل.
 */
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";
import { SEGMENTS_RECITER_ID } from "./quran/reciters";
import { FILES, RAW, parseRecitation } from "./quran/sources";

const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const ALLOWED_AUDIO_HOST = "audio-cdn.tarteel.ai";

function argPages(): number[] {
  const i = process.argv.indexOf("--pages");
  const raw = i >= 0 ? process.argv[i + 1] : undefined;
  if (!raw) throw new Error("Usage: npm run quran:audio -- --pages 1,2,604");
  const pages = raw.split(",").map(Number);
  if (pages.some((p) => !Number.isInteger(p) || p < 1 || p > 604)) throw new Error(`Bad --pages ${raw}`);
  return pages;
}

async function main() {
  const pages = argPages();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (.env.local)");

  const pool = new pg.Pool({ connectionString: DB_URL });
  const { rows } = await pool.query<{ surah: number; ayah: number }>(
    "select distinct surah, ayah from quran.words where page = any($1::smallint[]) order by surah, ayah", [pages],
  );
  await pool.end();

  const recitation = new Map(
    parseRecitation(fs.readFileSync(FILES.husary, "utf8")).map((r) => [`${r.surah}:${r.ayah}`, r.audioUrl]),
  );
  const dir = path.join(RAW, "audio", SEGMENTS_RECITER_ID);
  fs.mkdirSync(dir, { recursive: true });
  const storage = createClient(url, key, { auth: { persistSession: false } }).storage.from("reciter-audio");

  let downloaded = 0;
  let bytes = 0;
  for (const { surah, ayah } of rows) {
    const src = recitation.get(`${surah}:${ayah}`);
    if (!src) throw new Error(`No audio_url for ${surah}:${ayah}`);
    if (new URL(src).host !== ALLOWED_AUDIO_HOST) throw new Error(`Unexpected audio host in ${src}`);
    const file = `${String(surah).padStart(3, "0")}${String(ayah).padStart(3, "0")}.mp3`;
    const local = path.join(dir, file);
    if (!fs.existsSync(local)) {
      const res = await fetch(src);
      if (!res.ok) throw new Error(`Download failed ${src}: ${res.status}`);
      fs.writeFileSync(local, Buffer.from(await res.arrayBuffer()));
      downloaded++;
    }
    const body = fs.readFileSync(local);
    bytes += body.length;
    const { error } = await storage.upload(`${SEGMENTS_RECITER_ID}/${file}`, body, { contentType: "audio/mpeg", upsert: true });
    if (error) throw new Error(`Upload ${file}: ${error.message}`);
  }
  console.log(`${rows.length} ayah files (${downloaded} downloaded, ${(bytes / 1e6).toFixed(1)} MB) uploaded for pages ${pages.join(", ")}`);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
