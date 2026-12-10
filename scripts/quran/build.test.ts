// بيانات وهمية صغيرة (من غير أي نص قرآني) لاختبار قواعد التحقق في buildDataset.
import { describe, expect, it } from "vitest";
import { buildDataset, checkSegments, sha256 } from "./build";
import type { ApprovedDifference, QulWord, Sources } from "./types";

function tinySources(tanzilText: string, qulWords: string[], approved: ApprovedDifference[] = []): Sources {
  const words: QulWord[] = qulWords.map((text, i) => ({ id: i + 1, surah: 1, ayah: 1, word: i + 1, text }));
  words.push({ id: words.length + 1, surah: 1, ayah: 1, word: words.length + 1, text: "١" }); // رقم الآية
  return {
    tanzil: [{ index: 1, name: "s", ayahs: [{ index: 1, text: tanzilText }] }],
    meta: {
      surahs: [{ index: 1, ayas: 1, name: "s", type: "Meccan" }],
      juzStarts: [{ index: 1, sura: 1, aya: 1 }],
      quarterStarts: [{ index: 1, sura: 1, aya: 1 }],
      pageStarts: [{ index: 1, sura: 1, aya: 1 }],
    },
    qulWords: words,
    layout: [{ page: 1, line: 1, type: "ayah", centered: true, firstWordId: 1, lastWordId: words.length, surah: null }],
    recitation: [],
    approved: { reviewed_against: "test", entries: approved },
  };
}

describe("buildDataset text matching", () => {
  it("accepts identical text and uses the Tanzil words verbatim", () => {
    const r = buildDataset(tinySources("aa bb", ["aa", "bb"]));
    expect(r.unapproved).toEqual([]);
    expect(r.words.map((w) => w.text_uthmani)).toEqual(["aa", "bb"]);
    expect(r.ayahs[0]?.text_uthmani).toBe("aa bb");
  });

  it("stops on a letter difference that nobody reviewed", () => {
    const r = buildDataset(tinySources("aa bb", ["aa", "bx"]));
    expect(r.unapproved.map((d) => d.ayah)).toEqual(["1:1"]);
    expect(r.words).toEqual([]);
  });

  it("accepts a reviewed difference only while both texts keep the reviewed hashes", () => {
    const approval: ApprovedDifference = {
      ayah: "1:1", tanzil_sha256: sha256("aa bb"), qul_sha256: sha256("aa bx"), decision: "tanzil_correct",
    };
    const ok = buildDataset(tinySources("aa bb", ["aa", "bx"], [approval]));
    expect(ok.unapproved).toEqual([]);
    expect(ok.approvedUsed).toEqual(["1:1"]);
    expect(ok.words.map((w) => w.text_uthmani)).toEqual(["aa", "bb"]);

    const changed = buildDataset(tinySources("aa bb", ["aa", "by"], [approval]));
    expect(changed.unapproved.map((d) => d.ayah)).toEqual(["1:1"]);
  });

  it("never imports when the reviewer marked Tanzil as wrong", () => {
    const approval: ApprovedDifference = {
      ayah: "1:1", tanzil_sha256: sha256("aa bb"), qul_sha256: sha256("aa bx"), decision: "tanzil_wrong",
    };
    const r = buildDataset(tinySources("aa bb", ["aa", "bx"], [approval]));
    expect(r.errors.some((e) => e.includes("marked the Tanzil text as wrong"))).toBe(true);
  });

  it("maps several Tanzil words onto one QUL position with an approved word_map", () => {
    const approval: ApprovedDifference = {
      ayah: "1:1", tanzil_sha256: sha256("aa bb cc"), qul_sha256: sha256("aa bb cc".replace("bb cc", "bbcc")),
      decision: "tanzil_correct", word_map: [{ qul_position: 2, tanzil_words: [2, 3] }],
    };
    const r = buildDataset(tinySources("aa bb cc", ["aa", "bbcc"], [approval]));
    expect(r.words.map((w) => w.text_uthmani)).toEqual(["aa", "bb cc"]);
  });
});

describe("checkSegments", () => {
  it("accepts complete, ordered timings (repeats allowed)", () => {
    expect(checkSegments([[1, 0, 100], [2, 150, 300], [2, 400, 500]], 2)).toEqual({ ok: true });
  });

  it("rejects positions outside the ayah (different word numbering)", () => {
    expect(checkSegments([[1, 0, 100], [3, 150, 300]], 2).ok).toBe(false);
  });

  it("rejects missing words and broken timings", () => {
    expect(checkSegments([[1, 0, 100]], 2).ok).toBe(false);
    expect(checkSegments([[1, 100, 100], [2, 150, 300]], 2).ok).toBe(false);
    expect(checkSegments(null, 2).ok).toBe(false);
  });
});
