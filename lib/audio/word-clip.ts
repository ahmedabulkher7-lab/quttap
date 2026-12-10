import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { parseWordKey, type WordKey } from "@/lib/quran/keys";

/** المقطع اللي يتشغل من ملف الآية. endMs = null يعني شغّل الآية كلها. */
export type WordClip = WordKey & { startMs: number; endMs: number | null };

export type SegmentRow = { position: number; start_ms: number; end_ms: number };

/**
 * يحسب المقطع من segments الآية.
 * لو القارئ مالوش توقيت للآية دي (أو للكلمة دي)، الآية بتتشغل كلها (SPEC §5).
 */
export function clipFromSegments(key: WordKey, segments: readonly SegmentRow[] | null): WordClip {
  const seg = segments?.find((s) => s.position === key.position);
  if (!seg) return { ...key, startMs: 0, endMs: null };
  return { ...key, startMs: seg.start_ms, endMs: seg.end_ms };
}

type QuranClient = SupabaseClient<Database, "quran">;

/** wordClip(reciter, "2:4:5") → بداية ونهاية الكلمة في ملف الآية بتاع القارئ. */
export async function wordClip(client: QuranClient, reciterId: string, key: string): Promise<WordClip> {
  const k = parseWordKey(key);
  const { data, error } = await client
    .from("word_segments")
    .select("position, start_ms, end_ms")
    .eq("reciter_id", reciterId)
    .eq("surah", k.surah)
    .eq("ayah", k.ayah)
    .eq("position", k.position);
  if (error) throw new Error(`wordClip(${reciterId}, ${key}): ${error.message}`);
  return clipFromSegments(k, data);
}
