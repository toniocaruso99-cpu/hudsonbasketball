import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Flag, Game, League, Report, SubmitInput } from "./types";
import { computeFlags } from "./flags";
import { GAME_WINDOW_DAYS, addDays } from "./games";

/**
 * Data access for Game Report. The gr_* tables have RLS on and no policies, so every call goes
 * through the service-role client and must be scoped by league_id explicitly.
 */
const db = () => createSupabaseAdminClient();

interface LeagueRow { id: string; slug: string; name: string; short_name: string; intro: string }
interface GameRow { id: string; game_date: string; tip_time: string; home_team: string; away_team: string; level: string }
interface ReportRow {
  id: string; game_id: string | null; game_date: string; tip_time: string; home_team: string; away_team: string;
  referee_name: string; referee_email: string;
  rating_coaches: number; rating_players: number; rating_table: number; rating_site: number;
  raw_notes: string; incidents: Report["incidents"]; site_manager: string;
  locker_room: Partial<Report["lockerRoom"]>; escort: Partial<Report["escort"]>;
  board_summary: string; community_notes: string; flags: Flag[]; flags_resolved: boolean;
  ai_organized: boolean; is_sample: boolean; created_at: string;
}

const toLeague = (r: LeagueRow): League => ({ id: r.id, slug: r.slug, name: r.name, shortName: r.short_name, intro: r.intro });
const toGame = (r: GameRow): Game => ({ id: r.id, gameDate: r.game_date, tipTime: r.tip_time, homeTeam: r.home_team, awayTeam: r.away_team, level: r.level });
const toReport = (r: ReportRow): Report => ({
  id: r.id, gameId: r.game_id, gameDate: r.game_date, tipTime: r.tip_time, homeTeam: r.home_team, awayTeam: r.away_team,
  refereeName: r.referee_name, refereeEmail: r.referee_email,
  ratings: { coaches: r.rating_coaches, players: r.rating_players, table: r.rating_table, site: r.rating_site },
  rawNotes: r.raw_notes, incidents: r.incidents ?? [], siteManager: r.site_manager,
  lockerRoom: { access: r.locker_room?.access ?? "unknown", locked: r.locker_room?.locked ?? null, adequate: r.locker_room?.adequate ?? null, notes: r.locker_room?.notes ?? "" },
  escort: { escorted: r.escort?.escorted ?? null, needed: r.escort?.needed ?? null, notes: r.escort?.notes ?? "" },
  boardSummary: r.board_summary, communityNotes: r.community_notes, flags: r.flags ?? [], flagsResolved: r.flags_resolved,
  aiOrganized: r.ai_organized, isSample: r.is_sample, createdAt: r.created_at,
});

export async function getLeague(slug: string): Promise<League | null> {
  const { data, error } = await db().from("gr_leagues").select("id, slug, name, short_name, intro").eq("slug", slug).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toLeague(data as LeagueRow) : null;
}

/** Games a referee could be reporting on: the last GAME_WINDOW_DAYS days up to today. */
export async function listRecentGames(leagueId: string, today: string): Promise<Game[]> {
  const PAGE = 1000; // Supabase returns at most 1000 rows per request, so read in pages.
  const games: Game[] = [];
  for (let start = 0; ; start += PAGE) {
    const { data, error } = await db()
      .from("gr_games").select("id, game_date, tip_time, home_team, away_team, level")
      .eq("league_id", leagueId).gte("game_date", addDays(today, -GAME_WINDOW_DAYS)).lte("game_date", today)
      .order("game_date", { ascending: false }).order("id")
      .range(start, start + PAGE - 1);
    if (error) throw new Error(error.message);
    games.push(...(data as GameRow[]).map(toGame));
    if (data.length < PAGE) return games;
  }
}

export async function insertReport(league: League, input: SubmitInput): Promise<{ id: string; flags: Flag[] }> {
  let game: { game_date: string; tip_time: string; home_team: string; away_team: string };
  if (input.gameId) {
    const { data, error } = await db().from("gr_games").select("game_date, tip_time, home_team, away_team")
      .eq("id", input.gameId).eq("league_id", league.id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error("That game isn't on this league's schedule.");
    game = data;
  } else if (input.customGame) {
    const c = input.customGame;
    game = { game_date: c.gameDate, tip_time: c.tipTime, home_team: c.homeTeam, away_team: c.awayTeam };
  } else {
    throw new Error("Pick the game you worked.");
  }
  const flags = computeFlags(input, input.ratings);
  const { data, error } = await db().from("gr_reports").insert({
    league_id: league.id, game_id: input.gameId, ...game,
    referee_name: input.refereeName, referee_email: input.refereeEmail.toLowerCase(),
    rating_coaches: input.ratings.coaches, rating_players: input.ratings.players,
    rating_table: input.ratings.table, rating_site: input.ratings.site,
    raw_notes: input.rawNotes, incidents: input.incidents, site_manager: input.siteManager,
    locker_room: input.lockerRoom, escort: input.escort,
    board_summary: input.boardSummary, community_notes: input.communityNotes,
    flags, ai_organized: input.aiOrganized,
  }).select("id").single();
  if (error) throw new Error(error.message);
  return { id: (data as { id: string }).id, flags };
}

const REPORT_COLS = "id, game_id, game_date, tip_time, home_team, away_team, referee_name, referee_email, rating_coaches, rating_players, rating_table, rating_site, raw_notes, incidents, site_manager, locker_room, escort, board_summary, community_notes, flags, flags_resolved, ai_organized, is_sample, created_at";

export async function listReports(leagueId: string, range?: { from?: string; to?: string }): Promise<Report[]> {
  let q = db().from("gr_reports").select(REPORT_COLS).eq("league_id", leagueId);
  if (range?.from) q = q.gte("game_date", range.from);
  if (range?.to) q = q.lte("game_date", range.to);
  const { data, error } = await q.order("game_date", { ascending: false }).order("created_at", { ascending: false }).limit(1000);
  if (error) throw new Error(error.message);
  return (data as unknown as ReportRow[]).map(toReport);
}

export async function getReport(leagueId: string, id: string): Promise<Report | null> {
  const { data, error } = await db().from("gr_reports").select(REPORT_COLS).eq("league_id", leagueId).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toReport(data as unknown as ReportRow) : null;
}

export async function setFlagsResolved(leagueId: string, id: string, resolved: boolean): Promise<void> {
  const { error } = await db().from("gr_reports").update({ flags_resolved: resolved }).eq("league_id", leagueId).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Notes referees wrote for other referees, per school (home team), newest first. */
export async function communityNotes(leagueId: string): Promise<{ school: string; gameDate: string; awayTeam: string; note: string }[]> {
  const { data, error } = await db().from("gr_reports").select("home_team, away_team, game_date, community_notes")
    .eq("league_id", leagueId).neq("community_notes", "").order("game_date", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return (data as { home_team: string; away_team: string; game_date: string; community_notes: string }[])
    .map((r) => ({ school: r.home_team, awayTeam: r.away_team, gameDate: r.game_date, note: r.community_notes }));
}
