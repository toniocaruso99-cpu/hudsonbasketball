"use server";

import { z } from "zod";
import { aiConfigured, organizeNotes, splitVenueTips } from "@/lib/report/ai";
import { getLeague, insertReport } from "@/lib/report/repo";
import { MAX_NOTES_CHARS, submitSchema, type Flag, type Organized } from "@/lib/report/types";
import { keepVenueTipsOnly } from "@/lib/report/venue-tips";

const organizeInput = z.object({
  slug: z.string().min(1).max(40),
  notes: z.string().trim().min(10, "Say or type a bit more about the game first.").max(MAX_NOTES_CHARS, "Keep your notes under 12,000 characters."),
  game: z.object({
    gameDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    tipTime: z.string().max(20),
    homeTeam: z.string().min(1).max(80),
    awayTeam: z.string().min(1).max(80),
  }),
  ratings: submitSchema.shape.ratings,
});

export type OrganizeResult = { ok: true; organized: Organized } | { ok: false; error: string };

/** Public (no login): turns the referee's notes into report fields. Nothing is saved here. */
export async function organizeNotesAction(input: z.input<typeof organizeInput>): Promise<OrganizeResult> {
  const parsed = organizeInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  if (!aiConfigured()) return { ok: false, error: "AI isn't set up on this site yet. Fill in the fields by hand." };
  try {
    const league = await getLeague(parsed.data.slug);
    if (!league) return { ok: false, error: "This league link is not valid." };
    const organized = await organizeNotes(parsed.data);
    return { ok: true, organized };
  } catch (e) {
    console.error("organizeNotesAction", e);
    return { ok: false, error: "Couldn't organise your notes right now. Fill in the fields by hand, or try again." };
  }
}

export type SubmitResult = { ok: true; flags: Flag[]; tipsHeld: boolean } | { ok: false; error: string };

export async function submitReportAction(slug: string, input: unknown): Promise<SubmitResult> {
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  try {
    const league = await getLeague(slug);
    if (!league) return { ok: false, error: "This league link is not valid." };
    const { report, held } = await keepVenueTipsOnly(parsed.data, aiConfigured() ? splitVenueTips : null);
    const { flags } = await insertReport(league, report);
    return { ok: true, flags, tipsHeld: held };
  } catch (e) {
    console.error("submitReportAction", e);
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't send the report. Try again." };
  }
}
