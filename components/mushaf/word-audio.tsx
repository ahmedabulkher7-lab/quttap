"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { clipFromSegments } from "@/lib/audio/word-clip";
import { parseWordKey } from "@/lib/quran/keys";
import type { AyahPlayback } from "@/lib/quran/playback";

type WordAudio = {
  playing: string | null;
  canPlay: (ayahKey: string) => boolean;
  play: (wordKey: string) => void;
};

const WordAudioContext = createContext<WordAudio | null>(null);

export function useWordAudio(): WordAudio {
  const ctx = useContext(WordAudioContext);
  if (!ctx) throw new Error("useWordAudio must be used inside <WordAudioProvider>");
  return ctx;
}

/** مشغّل واحد للصفحة: بيشغّل مقطع الكلمة من ملف الآية بتاع القارئ. */
export function WordAudioProvider({
  ayahs,
  children,
}: {
  ayahs: Record<string, AyahPlayback>;
  children: React.ReactNode;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (timer.current !== null) clearInterval(timer.current);
    timer.current = null;
    audioRef.current?.pause();
    setPlaying(null);
  }, []);

  useEffect(() => stop, [stop]);

  const play = useCallback(
    (wordKey: string) => {
      const audio = audioRef.current;
      const key = parseWordKey(wordKey);
      const entry = ayahs[`${key.surah}:${key.ayah}`];
      if (!audio || !entry) return;
      stop();

      const clip = clipFromSegments(key, entry.segments);
      const tick = () => {
        if (clip.endMs !== null && audio.currentTime * 1000 >= clip.endMs) {
          stop();
          return;
        }
        if (audio.ended) stop();
      };
      const start = () => {
        audio.currentTime = clip.startMs / 1000;
        setPlaying(wordKey);
        // نراقب نهاية المقطع بعد ما التشغيل يبدأ فعلًا (كل 20ms؛ requestAnimationFrame بيقف لو الصفحة مش ظاهرة)
        audio.play().then(
          () => { timer.current = setInterval(tick, 20); },
          () => setPlaying(null),
        );
      };

      if (audio.src !== entry.url) {
        audio.src = entry.url;
        audio.addEventListener("loadedmetadata", start, { once: true });
        audio.load();
      } else {
        start();
      }
    },
    [ayahs, stop],
  );

  const value = useMemo<WordAudio>(
    () => ({ playing, play, canPlay: (k) => k in ayahs }),
    [playing, play, ayahs],
  );

  return (
    <WordAudioContext.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="none" data-testid="word-audio" data-playing={playing ?? ""} hidden />
    </WordAudioContext.Provider>
  );
}

/** كلمة في المصحف: الضغط عليها بيشغّل نطقها. */
export function PlayableWord({ wordKey, ayahKey, text }: { wordKey: string; ayahKey: string; text: string }) {
  const { play, playing, canPlay } = useWordAudio();
  const enabled = canPlay(ayahKey);
  const active = playing === wordKey;
  return (
    <button
      type="button"
      data-word={wordKey}
      disabled={!enabled}
      aria-pressed={active}
      onClick={() => play(wordKey)}
      className={`rounded px-0.5 transition-colors enabled:cursor-pointer enabled:hover:bg-primary/10 ${
        active ? "bg-primary/20 text-primary" : ""
      }`}
    >
      {text}
    </button>
  );
}
