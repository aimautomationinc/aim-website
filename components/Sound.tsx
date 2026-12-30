"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

type SoundName = "power" | "tick" | "click" | "packet";

const SoundContext = createContext<{ enabled: boolean; toggle: () => void; play: (name: SoundName) => void }>({
  enabled: false,
  toggle: () => undefined,
  play: () => undefined,
});

export function useSound() {
  return useContext(SoundContext);
}

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const ctx = useRef<AudioContext | null>(null);

  useEffect(() => {
    setEnabled(window.localStorage.getItem("aim-sound") === "1");
  }, []);

  const api = useMemo(() => {
    const play = (name: SoundName) => {
      if (window.localStorage.getItem("aim-sound") !== "1") return;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!ctx.current) ctx.current = new AudioCtx();
      const audio = ctx.current;
      if (audio.state === "suspended") void audio.resume();
      const now = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const map: Record<SoundName, [number, number, OscillatorType, number]> = {
        power: [220, 0.45, "sine", 0.03],
        tick: [740, 0.05, "sine", 0.015],
        click: [180, 0.06, "triangle", 0.02],
        packet: [520, 0.08, "sine", 0.018],
      };
      const [freq, dur, type, volume] = map[name];
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (name === "power") osc.frequency.exponentialRampToValueAtTime(660, now + dur);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    };
    return {
      enabled,
      toggle: () => {
        setEnabled((current) => {
          const next = !current;
          window.localStorage.setItem("aim-sound", next ? "1" : "0");
          if (next) play("tick");
          return next;
        });
      },
      play,
    };
  }, [enabled]);

  return <SoundContext.Provider value={api}>{children}</SoundContext.Provider>;
}
