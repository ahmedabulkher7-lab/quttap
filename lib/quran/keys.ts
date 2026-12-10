/** مفتاح الكلمة في كل حتة: "surah:ayah:position" (مثلًا "2:4:5"). */
export type WordKey = { surah: number; ayah: number; position: number };
export type AyahKey = { surah: number; ayah: number };

const WORD_KEY = /^(\d{1,3}):(\d{1,3}):(\d{1,3})$/;
const AYAH_KEY = /^(\d{1,3}):(\d{1,3})$/;

export function parseWordKey(key: string): WordKey {
  const m = WORD_KEY.exec(key);
  if (!m) throw new Error(`Invalid word key: ${key}`);
  const [surah, ayah, position] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (surah < 1 || surah > 114 || ayah < 1 || position < 1) throw new Error(`Invalid word key: ${key}`);
  return { surah, ayah, position };
}

export function parseAyahKey(key: string): AyahKey {
  const m = AYAH_KEY.exec(key);
  if (!m) throw new Error(`Invalid ayah key: ${key}`);
  const [surah, ayah] = [Number(m[1]), Number(m[2])];
  if (surah < 1 || surah > 114 || ayah < 1) throw new Error(`Invalid ayah key: ${key}`);
  return { surah, ayah };
}

export const wordKey = (w: WordKey) => `${w.surah}:${w.ayah}:${w.position}`;
export const ayahKey = (a: AyahKey) => `${a.surah}:${a.ayah}`;

/** اسم ملف الآية عند القارئ: SSSAAA.mp3 */
export const ayahAudioFile = (a: AyahKey) =>
  `${String(a.surah).padStart(3, "0")}${String(a.ayah).padStart(3, "0")}.mp3`;

export const MUSHAF_PAGES = 604;

export function parsePageNumber(value: string): number | null {
  if (!/^\d{1,3}$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 && n <= MUSHAF_PAGES ? n : null;
}
