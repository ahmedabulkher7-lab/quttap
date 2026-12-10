// شرط قفل المرحلة 1: صفحات 1 و2 و604 بتظهر صح، والضغط على كلمة بيشغّلها بصوت قارئ.
// المقارنة مع قاعدة البيانات نفسها، ومفيش نص قرآني مكتوب في الاختبار.
import { expect, test } from "@playwright/test";
import pg from "pg";

const DB_URL = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

type DbWord = { key: string; text: string; line: number };

async function wordsOnPage(page: number): Promise<DbWord[]> {
  const client = new pg.Client({ connectionString: DB_URL });
  await client.connect();
  try {
    const { rows } = await client.query<DbWord>(
      `select surah || ':' || ayah || ':' || position as key, text_uthmani as text, line
       from quran.words where page = $1 order by surah, ayah, position`,
      [page],
    );
    return rows;
  } finally {
    await client.end();
  }
}

for (const pageNumber of [1, 2, 604]) {
  test(`mushaf page ${pageNumber} shows exactly the words stored for it, on their lines`, async ({ page }) => {
    const expected = await wordsOnPage(pageNumber);
    expect(expected.length).toBeGreaterThan(0);

    await page.goto(`/mushaf/${pageNumber}`);
    const view = page.getByTestId("mushaf-page");
    await expect(view).toHaveAttribute("data-page", String(pageNumber));

    const shown = await view.locator("[data-word]").evaluateAll((els) =>
      els.map((el) => ({
        key: el.getAttribute("data-word") ?? "",
        text: el.textContent ?? "",
        line: Number(el.closest("[data-line]")?.getAttribute("data-line")),
      })),
    );
    expect(shown).toEqual(expected);
  });
}

test("clicking a word plays its clip from the reciter's ayah file and then stops", async ({ page }) => {
  await page.goto("/mushaf/1");
  const audio = page.getByTestId("word-audio");
  const word = page.locator('[data-word="1:2:1"]');
  await expect(word).toBeEnabled();

  await word.click();
  await expect(audio).toHaveAttribute("data-playing", "1:2:1");
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
  expect(await audio.evaluate((a: HTMLAudioElement) => new URL(a.src).pathname)).toContain("/reciter-audio/");

  // المقطع بيقف لوحده عند نهاية الكلمة
  await expect(audio).toHaveAttribute("data-playing", "", { timeout: 10_000 });
  expect(await audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(true);
});

test("the sources page credits Tanzil with a link to tanzil.net", async ({ page }) => {
  await page.goto("/sources");
  await expect(page.getByRole("link", { name: "tanzil.net" })).toHaveAttribute("href", "https://tanzil.net");
  await expect(page.getByText("Creative Commons Attribution 3.0")).toBeVisible();
  await expect(page.getByRole("link", { name: "SIL Open Font License 1.1" })).toHaveAttribute(
    "href",
    "/fonts/amiri-quran/OFL.txt",
  );
  const license = await page.request.get("/fonts/amiri-quran/OFL.txt");
  expect(license.ok()).toBe(true);
});

test("Quran words use the licensed mushaf font, and the font actually loads", async ({ page }) => {
  await page.goto("/mushaf/1");
  const word = page.locator('[data-word="1:1:1"]');
  expect(await word.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/quran/i);
  await expect
    .poll(() => page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => f.status === "loaded" && /quran/i.test(f.family)); }))
    .toBe(true);
});
