"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { clock, motifBars, peaksToBars, SPEEDS } from "../../../lib/originals/embed";
import styles from "./Media.module.css";

/**
 * Custom player on the native audio element. No autoplay, metadata only until the listener presses play.
 * Without JavaScript the native controls stay visible. The waveform is static: real peaks when supplied, otherwise a decorative motif.
 */
export function AudioPlayer({ src, title, duration: known, peaks = [], seed }: { src: string; title: string; duration?: number; peaks?: number[]; seed: string }) {
  const el = useRef<HTMLAudioElement>(null);
  const ready = useSyncExternalStore(() => () => undefined, () => true, () => false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(known ?? 0);
  const [speed, setSpeed] = useState<number>(1);
  const [volume, setVolume] = useState(1);
  const bars = useMemo(() => (peaks.length ? peaksToBars(peaks) : motifBars(seed)), [peaks, seed]);

  const a = () => el.current;
  const toggle = () => { const m = a(); if (!m) return; if (m.paused) void m.play(); else m.pause(); };
  const progress = length ? time / length : 0;

  return (
    <section className={styles.player} aria-label={`Audio player: ${title}`}>
      <audio ref={el} src={src} preload="metadata" controls={!ready} aria-label={title}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => { if (Number.isFinite(e.currentTarget.duration)) setLength(e.currentTarget.duration); }} />
      {ready && (
        <>
          <div className={styles.wave} aria-hidden="true">
            {bars.map((h, i) => <span key={i} style={{ height: `${h}%` }} data-played={(i + 1) / bars.length <= progress} />)}
          </div>
          <div className={styles.row}>
            <button type="button" className={styles.btn} onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? "Pause" : "Play"}</button>
            <span className={styles.time} aria-hidden="true">{clock(time)} / {clock(length)}</span>
            <input className={styles.range} type="range" aria-label="Seek" min={0} max={Math.max(1, Math.floor(length))} step={1} value={Math.min(Math.floor(time), Math.floor(length) || 0)}
              aria-valuetext={`${clock(time)} of ${clock(length)}`}
              onChange={(e) => { const m = a(); if (m) { m.currentTime = Number(e.currentTarget.value); setTime(m.currentTime); } }} />
          </div>
          <div className={styles.row}>
            <label className={styles.lab}>Speed
              <select className={styles.sel} value={speed} onChange={(e) => { const v = Number(e.currentTarget.value); setSpeed(v); if (a()) a()!.playbackRate = v; }}>
                {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
              </select>
            </label>
            <label className={styles.lab}>Volume
              <input className={styles.vol} type="range" min={0} max={1} step={0.05} value={volume} aria-valuetext={`${Math.round(volume * 100)} percent`}
                onChange={(e) => { const v = Number(e.currentTarget.value); setVolume(v); if (a()) a()!.volume = v; }} />
            </label>
          </div>
        </>
      )}
    </section>
  );
}
