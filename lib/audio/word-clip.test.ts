import { describe, expect, it } from "vitest";
import { parseWordKey } from "@/lib/quran/keys";
import { clipFromSegments } from "./word-clip";

describe("clipFromSegments", () => {
  const segments = [
    { position: 1, start_ms: 0, end_ms: 480 },
    { position: 2, start_ms: 600, end_ms: 1000 },
  ];

  it("returns the word's start and end from the segments", () => {
    expect(clipFromSegments(parseWordKey("2:4:2"), segments)).toEqual({
      surah: 2, ayah: 4, position: 2, startMs: 600, endMs: 1000,
    });
  });

  it("falls back to the whole ayah when the reciter has no segments", () => {
    expect(clipFromSegments(parseWordKey("2:4:2"), null)).toMatchObject({ startMs: 0, endMs: null });
    expect(clipFromSegments(parseWordKey("2:4:9"), segments)).toMatchObject({ startMs: 0, endMs: null });
  });
});

describe("parseWordKey", () => {
  it("parses surah:ayah:position", () => {
    expect(parseWordKey("2:4:5")).toEqual({ surah: 2, ayah: 4, position: 5 });
  });

  it("rejects malformed keys", () => {
    for (const bad of ["2:4", "0:1:1", "115:1:1", "2:4:0", "a:b:c", "2:4:5:6"]) {
      expect(() => parseWordKey(bad), bad).toThrow();
    }
  });
});
