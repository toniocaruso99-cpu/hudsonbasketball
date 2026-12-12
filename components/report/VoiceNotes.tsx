"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Textarea, cn } from "@/components/ui";

// Minimal typings for the browser's Web Speech API (Chrome, Edge, Safari incl. iOS). Not in lib.dom.
interface SpeechAlternative { transcript: string }
interface SpeechResult { isFinal: boolean; 0: SpeechAlternative; length: number }
interface SpeechEvent { resultIndex: number; results: { length: number; [i: number]: SpeechResult } }
interface SpeechErrorEvent { error: string }
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: SpeechEvent) => void) | null;
  onerror: ((e: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noSubscribe = () => () => {};

const join = (a: string, b: string) => (!a.trim() ? b.trim() : !b.trim() ? a : `${a.replace(/\s+$/, "")} ${b.trim()}`);

/**
 * Tap to speak. Speech is transcribed live by the browser (nothing is recorded or uploaded) and
 * appended to the notes, which stay editable. Falls back to typing (or the keyboard's own mic).
 */
export function VoiceNotes({ id, value, onChange, disabled }: { id: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  // null during server render, then whether this browser has speech recognition.
  const supported = useSyncExternalStore(noSubscribe, () => !!recognitionCtor(), () => null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const wantOn = useRef(false);
  const valueRef = useRef(value);

  useEffect(() => { valueRef.current = value; }, [value]);
  useEffect(() => () => { wantOn.current = false; rec.current?.abort(); }, []);

  function start() {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    setError(null);
    const r = new Ctor();
    r.lang = "en-US";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let finalText = "";
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else interimText += res[0].transcript;
      }
      if (finalText) onChange(join(valueRef.current, finalText));
      setInterim(interimText);
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      wantOn.current = false;
      setError(e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "Microphone access was blocked. Allow it in your browser settings, or type instead."
        : "Voice input stopped. Tap the mic to continue, or type.");
    };
    // Browsers end a session after a pause; keep going until the referee taps stop.
    r.onend = () => {
      setInterim("");
      if (wantOn.current) {
        try { r.start(); return; } catch { /* fall through */ }
      }
      setListening(false);
    };
    rec.current = r;
    wantOn.current = true;
    try {
      r.start();
      setListening(true);
    } catch {
      wantOn.current = false;
      setError("Couldn't start voice input. Type instead.");
    }
  }

  function stop() {
    wantOn.current = false;
    rec.current?.stop();
    setListening(false);
  }

  return (
    <div className="flex flex-col gap-3">
      {supported !== false ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-surface-2 px-4 py-5">
          <button
            type="button"
            onClick={listening ? stop : start}
            disabled={disabled || supported === null}
            aria-pressed={listening}
            className={cn(
              "grid size-20 place-items-center rounded-full text-accent-fg shadow-md transition-transform active:scale-95 disabled:opacity-50",
              listening ? "animate-pulse bg-bad-fg" : "bg-accent hover:bg-accent-hover",
            )}
          >
            {listening ? (
              <svg viewBox="0 0 24 24" className="size-8" fill="currentColor" aria-hidden><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </svg>
            )}
            <span className="sr-only">{listening ? "Stop voice input" : "Start voice input"}</span>
          </button>
          <p className="text-sm font-medium" aria-live="polite">{listening ? "Listening… tap to stop" : "Tap to speak"}</p>
          {interim ? <p className="max-w-full text-center text-sm italic text-fg-muted">{interim}</p> : null}
        </div>
      ) : (
        <p className="text-xs text-fg-muted">Voice input isn&apos;t available in this browser. Type below, or use your keyboard&apos;s microphone key.</p>
      )}
      {error ? <p className="text-xs text-bad-fg" role="alert">{error}</p> : null}
      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        rows={7}
        placeholder="Or type here. Your words appear here as you speak, and you can edit them."
      />
    </div>
  );
}
