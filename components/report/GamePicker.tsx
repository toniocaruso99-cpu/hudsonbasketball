"use client";

import { useState } from "react";
import { Button, Field, Input, cn } from "@/components/ui";
import { GAME_WINDOW_DAYS, addDays, defaultDay, gamesOnDay, searchGames } from "@/lib/report/games";
import { formatDate, type Game } from "@/lib/report/types";

const MAX_SHOWN = 8;

/** Pick a game by day (today / yesterday / a date) or by searching for a school. Shows just the chosen game once picked. */
export function GamePicker({ games, today, hour, selected, onSelect, onNotListed }: {
  games: Game[]; today: string; hour: number;
  selected: Game | null;
  onSelect: (id: string) => void;
  /** Called with the day being looked at, to start the "not listed" fields from. */
  onNotListed: (day: string) => void;
}) {
  const yesterday = addDays(today, -1);
  const [day, setDay] = useState(() => defaultDay(games, today, hour));
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [justPicked, setJustPicked] = useState(false);

  if (selected) {
    return (
      <div className="flex items-center gap-3 rounded-lg border-2 border-accent bg-accent-soft px-3 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-accent-soft-fg">Your game</p>
          <p className="mt-0.5 font-semibold">{selected.awayTeam} at {selected.homeTeam}</p>
          <p className="text-sm text-fg-muted">{details(selected, true)}</p>
        </div>
        <Button autoFocus={justPicked} onClick={() => onSelect("")}>Change</Button>
      </div>
    );
  }

  const searching = query.trim() !== "";
  const found = searching ? searchGames(games, query) : gamesOnDay(games, day);
  const shown = showAll ? found : found.slice(0, MAX_SHOWN);

  const goToDay = (d: string) => { setDay(d); setQuery(""); setShowAll(false); };
  const dayButton = (label: string, active: boolean, onClick: () => void) => (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-11 rounded-lg border px-2 text-sm font-semibold transition-colors",
        active ? "border-accent bg-accent text-accent-fg" : "border-border bg-surface text-fg hover:bg-surface-2",
      )}
    >
      {label}
    </button>
  );

  return (
    <div role="group" aria-label="Game" className="flex flex-col gap-3">
      <Field label="Which game did you work?" htmlFor="gr-search">
        <Input
          id="gr-search" type="search" placeholder="Search by school" autoComplete="off" className="h-11"
          value={query} onChange={(e) => { setQuery(e.target.value); setShowAll(false); }}
        />
      </Field>
      <div className="grid grid-cols-3 gap-2">
        {dayButton("Today", !searching && !picking && day === today, () => { setPicking(false); goToDay(today); })}
        {dayButton("Yesterday", !searching && !picking && day === yesterday, () => { setPicking(false); goToDay(yesterday); })}
        {dayButton("Pick a date", !searching && picking, () => { setPicking(true); setQuery(""); })}
      </div>
      {picking && !searching ? (
        <Input
          type="date" aria-label="Game date" className="h-11" value={day}
          min={addDays(today, -GAME_WINDOW_DAYS)} max={today}
          onChange={(e) => { if (e.target.value) goToDay(e.target.value); }}
        />
      ) : null}

      <p aria-live="polite" className="text-sm text-fg-muted">
        {searching
          ? found.length ? `${count(found.length)} in the last ${GAME_WINDOW_DAYS} days` : `No games match "${query.trim()}" in the last ${GAME_WINDOW_DAYS} days.`
          : found.length ? `${formatDate(day)}: ${count(found.length)}` : `No games listed for ${formatDate(day)}.`}
      </p>
      {shown.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {shown.map((g) => (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => { setJustPicked(true); onSelect(g.id); }}
                className="h-full w-full rounded-lg border border-border bg-surface px-3 py-3 text-left transition-colors hover:border-accent hover:bg-surface-2"
              >
                <span className="block text-sm font-semibold">{g.awayTeam} at {g.homeTeam}</span>
                <span className="mt-0.5 block text-sm text-fg-muted">{details(g, searching)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {found.length > shown.length ? <Button onClick={() => setShowAll(true)}>Show all {found.length} games</Button> : null}
      <button type="button" onClick={() => onNotListed(day)} className="self-start py-1 text-sm font-medium text-accent-ink hover:underline">
        My game isn&apos;t listed
      </button>
    </div>
  );
}

const count = (n: number) => `${n} ${n === 1 ? "game" : "games"}`;

function details(g: Game, withDate: boolean): string {
  return [withDate ? formatDate(g.gameDate) : "", g.tipTime, g.level].filter(Boolean).join(" · ");
}
