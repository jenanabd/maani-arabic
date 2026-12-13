/**
 * The teacher's voice for the current card: plays automatically (if on), with a mute switch.
 * Browsers block sound until the first tap; then the card's audio starts on that tap.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { setSetting, useSettings } from "../lib/settings";

export type Voice = {
  available: boolean;
  playing: boolean;
  /** Sound is blocked until the learner taps (autoplay policy). */
  blocked: boolean;
  /** The teacher has finished this card (or there is nothing to wait for). */
  finished: boolean;
  muted: boolean;
  toggle: () => void;
  replay: () => void;
};

export function useTeacherVoice(src: string | undefined, cardKey: string): Voice {
  const s = useSettings();
  const muted = s.lessonMode !== "listen";
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [finished, setFinished] = useState(true);

  // Read the latest setting inside callbacks without re-creating them.
  const enabledRef = useRef(!muted);
  enabledRef.current = !muted;
  const getEnabled = () => enabledRef.current;

  const stop = useCallback(() => {
    ref.current?.pause();
    ref.current = null;
    setPlaying(false);
  }, []);

  const play = useCallback(() => {
    stop();
    setBlocked(false);
    if (!src || !getEnabled()) {
      setFinished(true);
      return;
    }
    const au = new Audio(src);
    ref.current = au;
    setFinished(false);
    au.onended = () => {
      setPlaying(false);
      setFinished(true);
    };
    au.onerror = () => {
      setPlaying(false);
      setFinished(true);
    };
    au.play()
      .then(() => setPlaying(true))
      .catch(() => {
        setBlocked(true);
        setFinished(true);
      });
  }, [src, stop]);

  useEffect(() => {
    if (s.autoplayVoice) play();
    else {
      stop();
      setFinished(true);
    }
    return stop;
    // A new card (or lesson) restarts the voice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardKey, src]);

  // First tap anywhere unblocks a voice the browser held back.
  useEffect(() => {
    if (!blocked || muted) return;
    const go = (e: Event) => {
      if ((e.target as Element | null)?.closest?.("[data-voice-toggle]")) return;
      play();
    };
    const evs = ["click", "touchend", "keydown"] as const;
    evs.forEach((ev) => document.addEventListener(ev, go, { capture: true, once: true }));
    return () => evs.forEach((ev) => document.removeEventListener(ev, go, { capture: true }));
  }, [blocked, muted, play]);

  const toggle = useCallback(() => {
    if (!muted && blocked) {
      play();
      return;
    }
    const nowMuted = !muted;
    setSetting("lessonMode", nowMuted ? "read" : "listen");
    enabledRef.current = !nowMuted;
    if (nowMuted) {
      stop();
      setFinished(true);
    } else play();
  }, [muted, blocked, play, stop]);

  return { available: !!src, playing, blocked, finished, muted, toggle, replay: play };
}
