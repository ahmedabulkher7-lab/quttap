import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import type { SegmentRow } from "@/lib/audio/word-clip";
import { ayahAudioFile, parseAyahKey } from "./keys";

export type AyahPlayback = { url: string; segments: SegmentRow[] };
export type PagePlayback = {
  reciter: { id: string; name: string; licensed: boolean } | null;
  ayahs: Record<string, AyahPlayback>;
};

const BUCKET = "reciter-audio";
/** signed URLs قصيرة العمر (CLAUDE.md). */
const SIGNED_URL_SECONDS = 10 * 60;

/**
 * قارئ التطوير: قارئ رخصته مش متأكدة (enabled = false) ومخفي بالـ RLS.
 * بيتقري بالـ service role بس برا الـ production ولما QURAN_DEV_RECITER يتحدد.
 */
function devReciterId(): string | null {
  if (process.env.NODE_ENV === "production") return null;
  return process.env.QURAN_DEV_RECITER?.trim() || null;
}

export type ReciterSource = { id: string; name_ar: string; source: string; license: string; enabled: boolean };

/** القراء ومصادر أصواتهم لصفحة المصادر: المفعّلين، وقارئ التطوير برا الـ production. */
export async function listReciterSources(): Promise<ReciterSource[]> {
  const cols = "id, name_ar, source, license, enabled";
  const { data, error } = await createPublicClient().schema("quran").from("reciters").select(cols).order("id");
  if (error) throw new Error(`reciters: ${error.message}`);
  const devId = devReciterId();
  if (devId && !data.some((r) => r.id === devId)) {
    const dev = await createAdminClient().schema("quran").from("reciters").select(cols).eq("id", devId).maybeSingle();
    if (dev.error) throw new Error(`dev reciter: ${dev.error.message}`);
    if (dev.data) data.push(dev.data);
  }
  return data;
}

/** بيانات تشغيل كلمات الصفحة: رابط ملف كل آية وتوقيت كلماتها. */
export async function getPagePlayback(ayahKeys: string[]): Promise<PagePlayback> {
  const publicDb = createPublicClient();
  const { data: enabled, error } = await publicDb.schema("quran").from("reciters")
    .select("id, name_ar").order("id").limit(1);
  if (error) throw new Error(`reciters: ${error.message}`);

  let client = publicDb;
  let reciter: PagePlayback["reciter"] = enabled[0]
    ? { id: enabled[0].id, name: enabled[0].name_ar, licensed: true }
    : null;

  const devId = devReciterId();
  if (!reciter && devId) {
    client = createAdminClient();
    const { data, error: devErr } = await client.schema("quran").from("reciters")
      .select("id, name_ar").eq("id", devId).maybeSingle();
    if (devErr) throw new Error(`dev reciter: ${devErr.message}`);
    if (data) reciter = { id: data.id, name: data.name_ar, licensed: false };
  }
  if (!reciter || ayahKeys.length === 0) return { reciter, ayahs: {} };

  const keys = ayahKeys.map(parseAyahKey);
  const surahs = [...new Set(keys.map((k) => k.surah))];
  const { data: segs, error: segErr } = await client.schema("quran").from("word_segments")
    .select("surah, ayah, position, start_ms, end_ms")
    .eq("reciter_id", reciter.id).in("surah", surahs)
    .gte("ayah", Math.min(...keys.map((k) => k.ayah)))
    .lte("ayah", Math.max(...keys.map((k) => k.ayah)));
  if (segErr) throw new Error(`segments: ${segErr.message}`);

  const paths = keys.map((k) => `${reciter.id}/${ayahAudioFile(k)}`);
  const { data: signed, error: signErr } = await client.storage.from(BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
  if (signErr) throw new Error(`signed urls: ${signErr.message}`);

  const ayahs: Record<string, AyahPlayback> = {};
  keys.forEach((k, i) => {
    const url = signed[i]?.signedUrl;
    if (!url) return; // الملف مش مرفوع: الكلمة مش هتتشغل
    ayahs[`${k.surah}:${k.ayah}`] = {
      url,
      segments: segs
        .filter((s) => s.surah === k.surah && s.ayah === k.ayah)
        .map(({ position, start_ms, end_ms }) => ({ position, start_ms, end_ms })),
    };
  });
  return { reciter, ayahs };
}
