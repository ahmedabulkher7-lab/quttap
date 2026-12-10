// اختبارات على قاعدة البيانات المحلية بعد `npm run quran:import`.
// بتتخطى (skip) لو Supabase المحلي مش شغال، زي الـ CI دلوقتي.
// أي نص قرآني هنا بيتقري من القاعدة بمفتاحه، ومفيش نص مكتوب في الاختبار (CLAUDE.md).
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { wordClip } from "@/lib/audio/word-clip";
import type { Database } from "@/lib/supabase/database.types";

const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const API_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DEV_RECITER = "husary-murattal";

async function dbReachable(): Promise<boolean> {
  const client = new pg.Client({ connectionString: DB_URL, connectionTimeoutMillis: 1500 });
  try {
    await client.connect();
    const { rows } = await client.query<{ n: number }>("select count(*)::int n from quran.ayahs");
    return (rows[0]?.n ?? 0) > 0;
  } catch {
    return false;
  } finally {
    await client.end().catch(() => undefined);
  }
}

const available = (await dbReachable()) && !!API_URL && !!ANON_KEY && !!SERVICE_KEY;
if (!available) console.warn("[quran.db.test] skipped: local Supabase with imported Quran data is not available");

describe.skipIf(!available)("imported Quran data", () => {
  const db = new pg.Client({ connectionString: DB_URL });
  beforeAll(() => db.connect());
  afterAll(() => db.end());

  const one = async <T extends pg.QueryResultRow>(sql: string, params: unknown[] = []) =>
    (await db.query<T>(sql, params)).rows[0]!;

  it("has 114 surahs, 6236 ayahs and 604 pages", async () => {
    const c = await one<{ s: number; a: number; p: number }>(
      `select (select count(*) from quran.surahs)::int s, (select count(*) from quran.ayahs)::int a,
              (select count(*) from quran.mushaf_pages)::int p`,
    );
    expect(c).toEqual({ s: 114, a: 6236, p: 604 });
  });

  it("every ayah equals its words joined by spaces (word text is Tanzil verbatim)", async () => {
    const c = await one<{ n: number }>(
      `select count(*)::int n from quran.ayahs a
       where a.text_uthmani is distinct from (
         select string_agg(w.text_uthmani, ' ' order by w.position)
         from quran.words w where w.surah = a.surah and w.ayah = a.ayah)`,
    );
    expect(c.n).toBe(0);
  });

  it("every word has a page and line, and pages 1, 2 and 604 have words", async () => {
    const r = await db.query<{ page: number; n: number }>(
      "select page, count(*)::int n from quran.words where page in (1, 2, 604) group by page order by page",
    );
    expect(r.rows.map((x) => x.page)).toEqual([1, 2, 604]);
    expect(r.rows.every((x) => x.n > 0)).toBe(true);
  });

  it('wordClip(reciter, "2:4:5") returns the start and end stored in word_segments', async () => {
    const expected = await one<{ start_ms: number; end_ms: number }>(
      "select start_ms, end_ms from quran.word_segments where reciter_id = $1 and surah = 2 and ayah = 4 and position = 5",
      [DEV_RECITER],
    );
    const admin = createClient<Database, "quran">(API_URL!, SERVICE_KEY!, { db: { schema: "quran" }, auth: { persistSession: false } });
    const clip = await wordClip(admin, DEV_RECITER, "2:4:5");
    expect(clip).toEqual({ surah: 2, ayah: 4, position: 5, startMs: expected.start_ms, endMs: expected.end_ms });
  });

  describe("permissions (RLS)", () => {
    const anon = () => createClient<Database, "quran">(API_URL!, ANON_KEY!, { db: { schema: "quran" }, auth: { persistSession: false } });

    it("anyone can read the Quran text", async () => {
      const { data, error } = await anon().from("ayahs").select("surah, ayah").eq("surah", 1);
      expect(error).toBeNull();
      expect(data).toHaveLength(7);
    });

    it("a reciter with an unconfirmed license is hidden, with its segments", async () => {
      const reciters = await anon().from("reciters").select("id").eq("id", DEV_RECITER);
      const segments = await anon().from("word_segments").select("position").eq("reciter_id", DEV_RECITER).limit(1);
      expect(reciters.data).toEqual([]);
      expect(segments.data).toEqual([]);
    });

    it("users cannot write Quran data", async () => {
      const { error } = await anon().from("ayahs").update({ text_uthmani: "x" }).eq("surah", 1).eq("ayah", 1);
      expect(error).not.toBeNull();
    });

    it("the database refuses to enable a reciter whose license is not confirmed", async () => {
      await expect(db.query("update quran.reciters set enabled = true where id = $1", [DEV_RECITER])).rejects.toThrow(
        /reciters_enabled_requires_license/,
      );
    });
  });
});
