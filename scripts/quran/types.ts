export type AyahKey = `${number}:${number}`;

export type TanzilSurah = {
  index: number;
  name: string;
  ayahs: { index: number; text: string }[];
};

export type TanzilMeta = {
  surahs: { index: number; ayas: number; name: string; type: "Meccan" | "Medinan" }[];
  juzStarts: { index: number; sura: number; aya: number }[];
  quarterStarts: { index: number; sura: number; aya: number }[];
  pageStarts: { index: number; sura: number; aya: number }[];
};

export type QulWord = {
  id: number;
  surah: number;
  ayah: number;
  word: number;
  text: string;
};

export type LayoutLine = {
  page: number;
  line: number;
  type: "surah_name" | "basmallah" | "ayah";
  centered: boolean;
  firstWordId: number | null;
  lastWordId: number | null;
  surah: number | null;
};

/** [position, start_ms, end_ms] */
export type RawSegment = [number, number, number];

export type RecitationAyah = {
  surah: number;
  ayah: number;
  audioUrl: string;
  segments: RawSegment[] | null;
};

export type ApprovedDifference = {
  ayah: string;
  tanzil_sha256: string;
  qul_sha256: string;
  decision: "pending" | "tanzil_correct" | "tanzil_wrong";
  /** لو عدد الكلمات مختلف: كل موضع في QUL بيقابل أنهي كلمات من Tanzil (مرقمة من 1). */
  word_map?: { qul_position: number; tanzil_words: number[] }[];
  reviewer?: string;
  reviewed_at?: string;
  note?: string;
};

export type ApprovedDifferencesFile = {
  reviewed_against: string;
  entries: ApprovedDifference[];
};

export type Sources = {
  tanzil: TanzilSurah[];
  meta: TanzilMeta;
  qulWords: QulWord[];
  layout: LayoutLine[];
  recitation: RecitationAyah[];
  approved: ApprovedDifferencesFile;
};
