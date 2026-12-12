import { RATING_KEYS, type RatingKey, type Report } from "./types";

export type Averages = Record<RatingKey, number | null>;

export function averages(reports: Report[]): Averages {
  const out = {} as Averages;
  for (const k of RATING_KEYS) {
    out[k] = reports.length ? Math.round((reports.reduce((s, r) => s + r.ratings[k], 0) / reports.length) * 10) / 10 : null;
  }
  return out;
}

export interface SchoolRow {
  school: string;
  games: number;
  /** Site-related ratings: from games this school hosted. */
  hosted: number;
  table: number | null;
  site: number | null;
  /** Team-related ratings: from every game this school played (home or away). */
  coaches: number | null;
  players: number | null;
  incidents: number;
  openFlags: number;
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

/**
 * One row per school. Table and site ratings belong to the host; coach and player ratings
 * describe both teams, so they count for home and away (a report can't say which bench it meant).
 */
export function bySchool(reports: Report[]): SchoolRow[] {
  const schools = new Set<string>();
  for (const r of reports) { schools.add(r.homeTeam); schools.add(r.awayTeam); }
  return [...schools].map((school) => {
    const played = reports.filter((r) => r.homeTeam === school || r.awayTeam === school);
    const hosted = reports.filter((r) => r.homeTeam === school);
    return {
      school,
      games: played.length,
      hosted: hosted.length,
      table: avg(hosted.map((r) => r.ratings.table)),
      site: avg(hosted.map((r) => r.ratings.site)),
      coaches: avg(played.map((r) => r.ratings.coaches)),
      players: avg(played.map((r) => r.ratings.players)),
      incidents: played.reduce((n, r) => n + r.incidents.length, 0),
      openFlags: hosted.filter((r) => !r.flagsResolved).reduce((n, r) => n + r.flags.length, 0),
    };
  }).sort((a, b) => a.school.localeCompare(b.school));
}
