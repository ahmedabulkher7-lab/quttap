/**
 * قواعد مقارنة نص Tanzil بكلمات QUL.
 * الدوال دي بتتطبق على نسخة للمقارنة بس؛ النص المتخزن بيفضل زي ما هو في Tanzil.
 * أي حرف يتضاف لقوايم التجاهل هنا محتاج موافقة (CLAUDE.md، قواعد دقة القرآن).
 */

/** علامات الوقف (U+06D6–U+06DC) وعلامة السجدة (U+06E9). */
export const PAUSE_OR_SAJDAH = /[ۖ-ۜ۩]/gu;

/** اختلافات كتابة متفق إنها متتعدش: الميم الصغيرة، وعلامة الربع، وعلامة الاتجاه. */
export const IGNORED_MARKS = /[ۭۢ۞‏]/gu;

const ONLY_PAUSE_OR_SAJDAH = /^[ۖ-ۜ۩]+$/u;
const AYAH_NUMBER_MARKER = /^[٠-٩۰-۹\s]+$/u;

/** يجهّز نص للمقارنة بس. */
export function normalizeForCompare(text: string): string {
  return text
    .replace(PAUSE_OR_SAJDAH, "")
    .replace(IGNORED_MARKS, "")
    .normalize("NFC")
    .replace(/\s+/gu, " ")
    .trim();
}

/** كلمة QUL اللي هي رقم آخر الآية (مش كلمة من الآية). */
export function isAyahNumberMarker(text: string): boolean {
  return AYAH_NUMBER_MARKER.test(text);
}

/**
 * يقسم نص آية Tanzil لكلمات من غير ما يغيّر أي حرف.
 * علامة الوقف أو السجدة اللي جاية لوحدها بتتلزق في الكلمة اللي قبلها بنفس المسافة،
 * عشان لزق الكلمات بمسافة واحدة يرجّع نص Tanzil بالظبط.
 */
export function splitTanzilAyah(text: string): string[] {
  const tokens = text.split(" ");
  const words: string[] = [];
  for (const token of tokens) {
    if (token === "") {
      throw new Error("Unexpected empty token (double space) in Tanzil text");
    }
    const previous = words.at(-1);
    if (ONLY_PAUSE_OR_SAJDAH.test(token) && previous !== undefined) {
      words[words.length - 1] = `${previous} ${token}`;
    } else {
      words.push(token);
    }
  }
  return words;
}
