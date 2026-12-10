// الاختبارات دي بتستخدم نصوص وهمية (حروف لاتينية + code points)، ومفيهاش أي نص قرآني (CLAUDE.md).
import { describe, expect, it } from "vitest";
import { isAyahNumberMarker, normalizeForCompare, splitTanzilAyah } from "./text";

const PAUSE = "ۖ";
const SAJDAH = "۩";
const SMALL_LOW_MEEM = "ۭ";
const RUB = "۞";

describe("splitTanzilAyah", () => {
  it("splits on single spaces and keeps every character", () => {
    const text = "aa bb cc";
    expect(splitTanzilAyah(text)).toEqual(["aa", "bb", "cc"]);
  });

  it("attaches a standalone pause or sajdah mark to the previous word", () => {
    const text = `aa ${PAUSE} bb cc ${SAJDAH}`;
    const words = splitTanzilAyah(text);
    expect(words).toEqual([`aa ${PAUSE}`, "bb", `cc ${SAJDAH}`]);
    expect(words.join(" ")).toBe(text);
  });

  it("rejects double spaces instead of silently dropping them", () => {
    expect(() => splitTanzilAyah("aa  bb")).toThrow();
  });
});

describe("normalizeForCompare", () => {
  it("removes pause marks, sajdah sign and the approved ignored marks", () => {
    expect(normalizeForCompare(`a${SMALL_LOW_MEEM}b ${PAUSE} c${RUB}`)).toBe("ab c");
  });

  it("treats canonically equivalent sequences as equal (NFC)", () => {
    const composed = "آ"; // alef with madda
    const decomposed = "آ"; // alef + madda above
    expect(normalizeForCompare(decomposed)).toBe(normalizeForCompare(composed));
  });

  it("does not hide real letter differences", () => {
    expect(normalizeForCompare("أ")).not.toBe(normalizeForCompare("ا")); // alef with hamza vs alef
  });
});

describe("isAyahNumberMarker", () => {
  it("recognises Arabic-Indic digits only", () => {
    expect(isAyahNumberMarker("١٢")).toBe(true);
    expect(isAyahNumberMarker("ab")).toBe(false);
  });
});
