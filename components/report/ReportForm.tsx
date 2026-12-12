"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { Alert, Button, Card, CardBody, Field, Input, cn } from "@/components/ui";
import { organizeNotesAction, submitReportAction } from "@/app/(referee)/[league]/actions";
import {
  EMPTY_ORGANIZED, RATING_KEYS, RATING_META, gameLabel,
  type Flag, type Game, type Organized, type RatingKey,
} from "@/lib/report/types";
import { GamePicker } from "./GamePicker";
import { VoiceNotes } from "./VoiceNotes";
import { OrganizedEditor } from "./OrganizedEditor";

const OTHER = "__other";
const PROMPTS = [
  "Anything unusual? Technicals, ejections, fans, delays",
  "Was the AD or site manager there and helpful?",
  "Locker room: private? locked? big enough?",
  "Were you walked out to your car? Did you need it?",
  "Anything the league board should know",
  "Venue tips for the next crew: parking, entrance, table",
];

type Step = "write" | "review" | "done";

const noSubscribe = () => () => {};
let savedRaw: string | null = null;
let savedValue: { name?: string; email?: string } | null = null;
/** Stable snapshot of the saved referee (same object until localStorage changes). */
function readSavedReferee(): { name?: string; email?: string } | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem("gr_referee"); } catch { return null; }
  if (raw !== savedRaw) {
    savedRaw = raw;
    try { savedValue = raw ? (JSON.parse(raw) as { name?: string; email?: string }) : null; } catch { savedValue = null; }
  }
  return savedValue;
}

export function ReportForm({ slug, games, today, hour, aiEnabled }: {
  slug: string; games: Game[]; today: string; hour: number; aiEnabled: boolean;
}) {
  const [step, setStep] = useState<Step>("write");
  // Who the referee is, remembered on this device; typing overrides it.
  const saved = useSyncExternalStore(noSubscribe, readSavedReferee, () => null);
  const [nameInput, setName] = useState<string | null>(null);
  const [emailInput, setEmail] = useState<string | null>(null);
  const name = nameInput ?? saved?.name ?? "";
  const email = emailInput ?? saved?.email ?? "";
  const [gameId, setGameId] = useState("");
  const [custom, setCustom] = useState({ gameDate: today, tipTime: "", homeTeam: "", awayTeam: "" });
  const [ratings, setRatings] = useState<Partial<Record<RatingKey, number>>>({});
  const [notes, setNotes] = useState("");
  const [organized, setOrganized] = useState<Organized>(EMPTY_ORGANIZED);
  const [aiUsed, setAiUsed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [flags, setFlags] = useState<Flag[]>([]);
  const [tipsHeld, setTipsHeld] = useState(false);
  const [pending, startTransition] = useTransition();


  const game = gameId === OTHER
    ? (custom.homeTeam && custom.awayTeam && custom.gameDate ? custom : null)
    : games.find((g) => g.id === gameId) ?? null;
  const allRated = RATING_KEYS.every((k) => ratings[k]);

  function checkWriteStep(): string | null {
    if (!name.trim()) return "Type your name.";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "Type a valid email.";
    if (!game) return gameId === OTHER ? "Fill in the date and both teams." : "Pick the game you worked.";
    if (!allRated) return "Rate all four: coaches, players, table and site management.";
    return null;
  }

  function goReview(useAi: boolean) {
    const problem = checkWriteStep();
    if (problem) { setError(problem); return; }
    setError(null);
    setNotice(null);
    if (!useAi || !notes.trim()) {
      setAiUsed(false);
      setStep("review");
      return;
    }
    startTransition(async () => {
      const res = await organizeNotesAction({ slug, notes, game: game!, ratings: ratings as Record<RatingKey, number> });
      if (res.ok) {
        setOrganized(res.organized);
        setAiUsed(true);
      } else {
        setNotice(res.error);
      }
      setStep("review");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function submit() {
    setError(null);
    try { localStorage.setItem("gr_referee", JSON.stringify({ name: name.trim(), email: email.trim() })); } catch { /* ignore */ }
    startTransition(async () => {
      const res = await submitReportAction(slug, {
        ...organized,
        gameId: gameId === OTHER ? null : gameId,
        customGame: gameId === OTHER ? custom : null,
        refereeName: name,
        refereeEmail: email,
        ratings,
        rawNotes: notes,
        aiOrganized: aiUsed,
      });
      if (res.ok) {
        setFlags(res.flags);
        setTipsHeld(res.tipsHeld);
        setStep("done");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setError(res.error);
      }
    });
  }

  function reset() {
    setStep("write"); setGameId(""); setRatings({}); setNotes(""); setOrganized(EMPTY_ORGANIZED);
    setAiUsed(false); setFlags([]); setError(null); setNotice(null);
  }

  if (step === "done") {
    return (
      <Card>
        <CardBody className="flex flex-col items-center gap-3 py-10 text-center">
          <div className="grid size-12 place-items-center rounded-full bg-ok-bg text-2xl text-ok-fg" aria-hidden>✓</div>
          <h2 className="text-lg font-semibold">Report sent. Thank you!</h2>
          {flags.length ? (
            <p className="max-w-md text-sm text-fg-muted">
              Your assigners have been flagged about: {flags.map((f) => f.reason.toLowerCase()).join("; ")}.
            </p>
          ) : (
            <p className="text-sm text-fg-muted">Your assigners can see it now.</p>
          )}
          {tipsHeld ? (
            <p className="max-w-md text-sm text-fg-muted">
              Some of your tips for other referees weren&apos;t published: those only cover the venue and the table. Your assigners can still see them.
            </p>
          ) : null}
          <Button onClick={reset} className="mt-2">File another report</Button>
        </CardBody>
      </Card>
    );
  }

  if (step === "review") {
    return (
      <div className="flex flex-col gap-4">
        <Card>
          <CardBody className="flex flex-col gap-1">
            <p className="text-sm font-semibold">{game ? gameLabel(game) : ""}</p>
            <p className="text-xs text-fg-muted">
              {RATING_KEYS.map((k) => `${RATING_META[k].label} ${ratings[k]}/5`).join(" · ")}
            </p>
          </CardBody>
        </Card>
        {aiUsed ? (
          <Alert tone="ok">We organised your notes into the report below. Check it, fix anything that&apos;s off, and send.</Alert>
        ) : notice ? (
          <Alert tone="warn">{notice}</Alert>
        ) : null}
        <OrganizedEditor value={organized} onChange={setOrganized} highlightMissing={aiUsed} />
        {notes.trim() ? (
          <details className="rounded-lg border border-border bg-surface px-3 py-2 text-sm">
            <summary className="cursor-pointer font-medium">Your original notes</summary>
            <p className="mt-2 whitespace-pre-wrap text-fg-muted">{notes}</p>
          </details>
        ) : null}
        {error ? <Alert tone="bad">{error}</Alert> : null}
        <div className="sticky bottom-0 -mx-4 flex gap-2 border-t border-border bg-bg/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
          <Button onClick={() => setStep("write")} disabled={pending}>Back</Button>
          <Button variant="primary" onClick={submit} disabled={pending} className="flex-1 sm:flex-none">
            {pending ? "Sending…" : "Send report"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardBody className="flex flex-col gap-4">
          <h2 className="text-base font-semibold">1. Your game</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Your name" htmlFor="gr-name">
              <Input id="gr-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </Field>
            <Field label="Email" htmlFor="gr-email" hint="So assigners can follow up.">
              <Input id="gr-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
          </div>
          {gameId === OTHER ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2 sm:col-span-2">
                <p className="text-sm font-medium">Add your game</p>
                <button type="button" onClick={() => setGameId("")} className="py-1 text-sm font-medium text-accent-ink hover:underline">Back to the games</button>
              </div>
              <Field label="Date" htmlFor="gr-date"><Input id="gr-date" type="date" value={custom.gameDate} onChange={(e) => setCustom({ ...custom, gameDate: e.target.value })} /></Field>
              <Field label="Tip time" htmlFor="gr-time"><Input id="gr-time" placeholder="7:00 PM" value={custom.tipTime} onChange={(e) => setCustom({ ...custom, tipTime: e.target.value })} /></Field>
              <Field label="Away team" htmlFor="gr-away"><Input id="gr-away" value={custom.awayTeam} onChange={(e) => setCustom({ ...custom, awayTeam: e.target.value })} /></Field>
              <Field label="Home team" htmlFor="gr-home"><Input id="gr-home" value={custom.homeTeam} onChange={(e) => setCustom({ ...custom, homeTeam: e.target.value })} /></Field>
            </div>
          ) : (
            <GamePicker
              games={games} today={today} hour={hour}
              selected={games.find((g) => g.id === gameId) ?? null}
              onSelect={setGameId}
              onNotListed={(day) => { setCustom((c) => ({ ...c, gameDate: day })); setGameId(OTHER); }}
            />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="flex flex-col gap-4">
          <h2 className="text-base font-semibold">2. Rate the game</h2>
          {RATING_KEYS.map((k) => (
            <RatingRow key={k} k={k} value={ratings[k] ?? null} onChange={(v) => setRatings((r) => ({ ...r, [k]: v }))} />
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="flex flex-col gap-4">
          <div>
            <h2 className="text-base font-semibold">3. Tell us about the game</h2>
            <p className="mt-1 text-sm text-fg-muted">
              Talk like you would to your assigner. {aiEnabled ? "We'll organise it into the report for you." : ""} Try to cover:
            </p>
            <ul className="mt-2 grid gap-1 text-sm text-fg-muted sm:grid-cols-2">
              {PROMPTS.map((p) => <li key={p} className="flex gap-2"><span aria-hidden className="text-accent-ink">•</span>{p}</li>)}
            </ul>
          </div>
          <VoiceNotes id="gr-notes" value={notes} onChange={setNotes} disabled={pending} />
        </CardBody>
      </Card>

      {error ? <Alert tone="bad">{error}</Alert> : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        {aiEnabled ? (
          <>
            <Button variant="primary" onClick={() => goReview(true)} disabled={pending || !notes.trim()} className="h-12 sm:flex-1">
              {pending ? "Organising your notes…" : "Organise my report"}
            </Button>
            <Button onClick={() => goReview(false)} disabled={pending} className="h-12">Fill in the fields myself</Button>
          </>
        ) : (
          <Button variant="primary" onClick={() => goReview(false)} disabled={pending} className="h-12 sm:flex-1">Continue</Button>
        )}
      </div>
    </div>
  );
}

function RatingRow({ k, value, onChange }: { k: RatingKey; value: number | null; onChange: (v: number) => void }) {
  const meta = RATING_META[k];
  return (
    <div role="group" aria-label={`${meta.label}, 1 ${meta.low} to 5 ${meta.high}`}>
      <p className="mb-1.5 text-sm font-medium">{meta.label}</p>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            onClick={() => onChange(n)}
            className={cn(
              "h-11 rounded-lg border text-base font-semibold transition-colors",
              value === n
                ? n <= 2 ? "border-bad-border bg-bad-bg text-bad-fg" : n === 3 ? "border-warn-border bg-warn-bg text-warn-fg" : "border-ok-border bg-ok-bg text-ok-fg"
                : "border-border bg-surface text-fg-muted hover:bg-surface-2",
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-fg-muted"><span>{meta.low}</span><span>{meta.high}</span></div>
    </div>
  );
}
