/**
 * القراء اللي بيتسجلوا في quran.reciters.
 * أي قارئ رخصته مش متأكدة يفضل enabled = false (قاعدة البيانات نفسها بترفض غير كده).
 */
export const RECITERS = [
  {
    id: "husary-murattal",
    name_ar: "محمود خليل الحصري (مرتل)",
    audio_base_url: "storage://reciter-audio/husary-murattal",
    source:
      "QUL: https://qul.tarteel.ai/resources/recitation/mahmoud-khalil-al-husary-murattal — " +
      "audio originally at audio-cdn.tarteel.ai/quran/husary/",
    license: "غير مؤكدة (صفحة QUL: Not yet confirmed)",
    license_status: "unconfirmed",
    has_segments: true,
    enabled: false,
  },
] as const;

/** القارئ اللي الـ segments بتاعته جاية من FILES.husary. */
export const SEGMENTS_RECITER_ID = "husary-murattal";
