// Hudson Basketball game reports.
// Everything for it lives in lib/report, components/report, app/report and the gr_* tables.
import { z } from "zod";

export interface League {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  intro: string;
}

export interface Game {
  id: string;
  gameDate: string; // YYYY-MM-DD
  tipTime: string;
  homeTeam: string;
  awayTeam: string;
  level: string;
}

export const INCIDENT_TYPES = ["ejection", "technical", "fan_control", "delay_of_game", "injury", "security", "other"] as const;
export type IncidentType = (typeof INCIDENT_TYPES)[number];
export const INCIDENT_LABEL: Record<IncidentType, string> = {
  ejection: "Ejection",
  technical: "Technical foul",
  fan_control: "Fan control",
  delay_of_game: "Delay of game",
  injury: "Injury",
  security: "Security",
  other: "Other",
};

export const SEVERITIES = ["low", "medium", "high"] as const;

export const incidentSchema = z.object({
  type: z.enum(INCIDENT_TYPES),
  description: z.string().trim().min(1).max(1000),
  severity: z.enum(SEVERITIES),
});
export type Incident = z.infer<typeof incidentSchema>;

export const lockerRoomSchema = z.object({
  access: z.enum(["private", "shared", "unknown"]),
  locked: z.boolean().nullable(),
  adequate: z.boolean().nullable(),
  notes: z.string().max(1000),
});
export type LockerRoom = z.infer<typeof lockerRoomSchema>;

export const escortSchema = z.object({
  escorted: z.boolean().nullable(),
  needed: z.boolean().nullable(),
  notes: z.string().max(1000),
});
export type Escort = z.infer<typeof escortSchema>;

/** The parts of a report the referee's spoken/typed notes are organised into. */
export const organizedSchema = z.object({
  incidents: z.array(incidentSchema).max(20),
  siteManager: z.string().max(2000),
  lockerRoom: lockerRoomSchema,
  escort: escortSchema,
  boardSummary: z.string().max(4000),
  communityNotes: z.string().max(4000),
});
export type Organized = z.infer<typeof organizedSchema>;

export const EMPTY_ORGANIZED: Organized = {
  incidents: [],
  siteManager: "",
  lockerRoom: { access: "unknown", locked: null, adequate: null, notes: "" },
  escort: { escorted: null, needed: null, notes: "" },
  boardSummary: "",
  communityNotes: "",
};

export const RATING_KEYS = ["coaches", "players", "table", "site"] as const;
export type RatingKey = (typeof RATING_KEYS)[number];
export type Ratings = Record<RatingKey, number>;

export const RATING_META: Record<RatingKey, { label: string; low: string; high: string }> = {
  coaches: { label: "Coaches", low: "Very unprofessional", high: "Very professional" },
  players: { label: "Players", low: "Very unsportsmanlike", high: "Very respectful" },
  table: { label: "Table personnel", low: "Useless", high: "Exceptional" },
  site: { label: "Site management", low: "No presence", high: "Very helpful" },
};

export interface Flag {
  level: "high" | "medium";
  reason: string;
}

export interface Report extends Organized {
  id: string;
  gameId: string | null;
  gameDate: string;
  tipTime: string;
  homeTeam: string;
  awayTeam: string;
  refereeName: string;
  refereeEmail: string;
  ratings: Ratings;
  rawNotes: string;
  flags: Flag[];
  flagsResolved: boolean;
  aiOrganized: boolean;
  isSample: boolean;
  createdAt: string;
}

/** What the referee's form sends to be saved. */
export const submitSchema = organizedSchema.extend({
  gameId: z.string().uuid().nullable(),
  // Only used when the game isn't in the list.
  customGame: z
    .object({
      gameDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the game date"),
      tipTime: z.string().trim().max(20),
      homeTeam: z.string().trim().min(1, "Type the home team").max(80),
      awayTeam: z.string().trim().min(1, "Type the away team").max(80),
    })
    .nullable(),
  refereeName: z.string().trim().min(1, "Type your name").max(80),
  refereeEmail: z.string().trim().email("Type a valid email").max(200),
  ratings: z.object({
    coaches: z.number().int().min(1).max(5),
    players: z.number().int().min(1).max(5),
    table: z.number().int().min(1).max(5),
    site: z.number().int().min(1).max(5),
  }),
  rawNotes: z.string().max(12_000),
  aiOrganized: z.boolean(),
});
export type SubmitInput = z.infer<typeof submitSchema>;

export const MAX_NOTES_CHARS = 12_000;

export function gameLabel(g: { gameDate: string; tipTime: string; homeTeam: string; awayTeam: string }): string {
  return `${formatDate(g.gameDate)}: ${g.awayTeam} at ${g.homeTeam}${g.tipTime ? `, ${g.tipTime}` : ""}`;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d
    ? new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
    : iso;
}
