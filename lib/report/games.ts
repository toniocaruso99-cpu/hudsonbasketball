import type { Game } from "./types";

/** How far back the report form lists games. Older ones go through "My game isn't listed". */
export const GAME_WINDOW_DAYS = 30;

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Minutes after midnight for "7:00 PM" or "19:00"; unknown times sort last. */
function tipMinutes(tip: string): number {
  const m = tip.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?m?\.?$/i);
  if (!m) return Number.MAX_SAFE_INTEGER;
  let h = Number(m[1]);
  const half = m[3]?.toLowerCase();
  if (half) h = (h % 12) + (half === "p" ? 12 : 0);
  return h * 60 + Number(m[2] ?? 0);
}

export function gamesOnDay(games: Game[], day: string): Game[] {
  return games
    .filter((g) => g.gameDate === day)
    .sort((a, b) => tipMinutes(a.tipTime) - tipMinutes(b.tipTime) || a.homeTeam.localeCompare(b.homeTeam));
}

/** The day to open on. Before noon a referee is nearly always reporting on last night. */
export function defaultDay(games: Game[], today: string, hour: number): string {
  const yesterday = addDays(today, -1);
  const has = (d: string) => games.some((g) => g.gameDate === d);
  if (has(yesterday) && (hour < 12 || !has(today))) return yesterday;
  return today;
}

const words = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/['’.]/g, "").split(/[^a-z0-9]+/).filter(Boolean);

/** Every typed word must start a word in the team names or level ("st m" finds St. Mary's). Newest first. */
export function searchGames(games: Game[], query: string): Game[] {
  const wanted = words(query);
  if (!wanted.length) return [];
  return games
    .filter((g) => {
      const have = words(`${g.homeTeam} ${g.awayTeam} ${g.level}`);
      return wanted.every((w) => have.some((h) => h.startsWith(w)));
    })
    .sort((a, b) => b.gameDate.localeCompare(a.gameDate) || tipMinutes(a.tipTime) - tipMinutes(b.tipTime));
}
