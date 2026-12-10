/**
 * npm run quran:import
 *
 * يقرأ Tanzil وQUL من data/raw، ويتحقق منهم (CLAUDE.md، قواعد دقة القرآن)، ويكتب في schema quran.
 * أي اختلاف بيوقف الاستيراد ويطلع تقرير في data/reports، ومفيش أي تصليح أوتوماتيك.
 * الكتابة كلها في transaction واحدة: يا كله يتكتب يا مفيش حاجة.
 */
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { buildDataset, type BuildResult } from "./quran/build";
import { RECITERS, SEGMENTS_RECITER_ID } from "./quran/reciters";
import { FILES, ROOT, loadSources } from "./quran/sources";
import type { ApprovedDifferencesFile } from "./quran/types";

const REPORTS = path.join(ROOT, "data", "reports");
const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

function writeReport(result: BuildResult): string {
  fs.mkdirSync(REPORTS, { recursive: true });
  const lines: string[] = [
    "# تقرير استيراد القرآن",
    "",
    `التاريخ: ${new Date().toISOString()}`,
    "",
    "## الأعداد",
    "",
    ...Object.entries(result.stats).map(([k, v]) => `- ${k}: ${v}`),
    "",
    `## أخطاء بتوقف الاستيراد (${result.errors.length})`,
    "",
    ...result.errors.map((e) => `- ${e}`),
    "",
    `## اختلافات نص محتاجة مراجعة على المصحف المطبوع (${result.unapproved.length})`,
    "",
  ];
  for (const d of result.unapproved) {
    lines.push(`### ${d.ayah}: ${d.reason}`, "", `- Tanzil: ${d.tanzil}`, `- QUL: ${d.qul}`, "");
  }
  lines.push(
    `## اختلافات اتراجعت واتوافق عليها (${result.approvedUsed.length})`,
    "",
    result.approvedUsed.join("، ") || "—",
    "",
    `## آيات من غير توقيت كلمات (${result.segmentExclusions.length}): بتتشغل الآية كاملة`,
    "",
    ...result.segmentExclusions.map((x) => `- ${x.ayah}: ${x.reason}`),
    "",
  );
  const file = path.join(REPORTS, "import-report.md");
  fs.writeFileSync(file, lines.join("\n"));
  return file;
}

/** قالب للمراجعة: بيتملا بإيد الإنسان ويتحفظ في data/review/approved-differences.json */
function writeReviewTemplate(result: BuildResult): string {
  const template: ApprovedDifferencesFile = {
    reviewed_against: "مصحف المدينة النبوية المطبوع (رواية حفص) — اكتب الطبعة",
    entries: result.unapproved.map((d) => ({
      ayah: d.ayah,
      tanzil_sha256: d.tanzil_sha256,
      qul_sha256: d.qul_sha256,
      decision: "pending",
      reviewer: "",
      reviewed_at: "",
      note: d.reason,
    })),
  };
  const file = path.join(REPORTS, "approved-differences.template.json");
  fs.writeFileSync(file, JSON.stringify(template, null, 2) + "\n");
  return file;
}

async function insertRows(client: pg.PoolClient, table: string, rows: Record<string, unknown>[], types: Record<string, string>) {
  const cols = Object.keys(types);
  const CHUNK = 5000;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const params = cols.map((c) => chunk.map((r) => (types[c] === "jsonb" ? JSON.stringify(r[c]) : r[c])));
    const unnest = cols.map((c, j) => `$${j + 1}::${types[c] === "jsonb" ? "text" : types[c]}[]`).join(", ");
    const select = cols.map((c) => (types[c] === "jsonb" ? `${c}::jsonb` : c)).join(", ");
    await client.query(
      `insert into quran.${table} (${cols.join(", ")}) select ${select} from unnest(${unnest}) as t(${cols.join(", ")})`,
      params,
    );
  }
}

async function writeDatabase(result: BuildResult) {
  const pool = new pg.Pool({ connectionString: DB_URL });
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("truncate quran.word_segments, quran.words, quran.ayahs, quran.surahs, quran.mushaf_pages, quran.reciters");
    await insertRows(client, "surahs", result.surahs, { id: "smallint", name_ar: "text", ayah_count: "smallint", revelation: "text" });
    await insertRows(client, "ayahs", result.ayahs, {
      surah: "smallint", ayah: "smallint", text_uthmani: "text", page: "smallint", juz: "smallint", hizb: "smallint", rub: "smallint",
    });
    await insertRows(client, "words", result.words, {
      surah: "smallint", ayah: "smallint", position: "smallint", text_uthmani: "text", page: "smallint", line: "smallint",
    });
    await insertRows(client, "mushaf_pages", result.pages, { page: "smallint", lines: "jsonb" });
    await insertRows(client, "reciters", RECITERS.map((r) => ({ ...r })), {
      id: "text", name_ar: "text", audio_base_url: "text", source: "text", license: "text",
      license_status: "text", has_segments: "boolean", enabled: "boolean",
    });
    await insertRows(
      client, "word_segments",
      result.segments.map((s) => ({ reciter_id: SEGMENTS_RECITER_ID, ...s })),
      { reciter_id: "text", surah: "smallint", ayah: "smallint", position: "smallint", start_ms: "integer", end_ms: "integer" },
    );

    // تحقق بعد الكتابة: الأعداد في القاعدة نفسها
    const { rows } = await client.query<{ s: number; a: number; w: number; p: number }>(
      `select (select count(*) from quran.surahs)::int s, (select count(*) from quran.ayahs)::int a,
              (select count(*) from quran.words)::int w, (select count(*) from quran.mushaf_pages)::int p`,
    );
    const c = rows[0]!;
    if (c.s !== result.surahs.length || c.a !== result.ayahs.length || c.w !== result.words.length || c.p !== result.pages.length) {
      throw new Error(`Row counts after insert do not match: ${JSON.stringify(c)}`);
    }
    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  console.log("Reading sources…");
  const result = buildDataset(loadSources());
  const report = writeReport(result);
  console.log(result.stats);

  const blocked = result.errors.length > 0 || result.unapproved.length > 0;
  if (blocked) {
    console.error(`\nImport STOPPED: ${result.errors.length} error(s), ${result.unapproved.length} unreviewed text difference(s).`);
    console.error(`Report: ${path.relative(ROOT, report)}`);
    if (result.unapproved.length > 0) {
      const tpl = writeReviewTemplate(result);
      console.error(`Review template: ${path.relative(ROOT, tpl)}`);
      console.error(`After reviewing against the printed mushaf, save the decisions to ${path.relative(ROOT, FILES.approved)}`);
    }
    process.exit(1);
  }
  console.log(`Validation passed. Report: ${path.relative(ROOT, report)}`);
  if (dryRun) return;
  console.log("Writing to database…");
  await writeDatabase(result);
  console.log("Done.");
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
