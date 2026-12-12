"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isAdmin, signInAdmin, signOutAdmin } from "@/lib/report/admin-auth";
import { aiConfigured, summarizeLeague, type LeagueSummary } from "@/lib/report/ai";
import { getLeague, listReports, setFlagsResolved } from "@/lib/report/repo";

export async function adminSignInAction(slug: string, _prev: string | null, form: FormData): Promise<string | null> {
  const ok = await signInAdmin(String(form.get("passcode") ?? ""));
  if (!ok) return "That passcode isn't right.";
  redirect(`/${encodeURIComponent(slug)}/admin`);
}

export async function adminSignOutAction(slug: string): Promise<void> {
  await signOutAdmin();
  redirect(`/${encodeURIComponent(slug)}/admin`);
}

export async function setResolvedAction(slug: string, id: string, resolved: boolean): Promise<void> {
  if (!(await isAdmin())) throw new Error("Sign in first.");
  const league = await getLeague(slug);
  if (!league || !z.string().uuid().safeParse(id).success) throw new Error("Not found.");
  await setFlagsResolved(league.id, id, resolved);
  revalidatePath(`/${slug}/admin`);
}

const rangeSchema = z.object({ from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });

export type SummaryResult = { ok: true; summary: LeagueSummary; count: number } | { ok: false; error: string };

export async function generateSummaryAction(slug: string, range: { from: string; to: string }): Promise<SummaryResult> {
  if (!(await isAdmin())) return { ok: false, error: "Sign in first." };
  const r = rangeSchema.safeParse(range);
  if (!r.success || r.data.from > r.data.to) return { ok: false, error: "Pick a valid date range." };
  if (!aiConfigured()) return { ok: false, error: "AI isn't set up on this site yet (ANTHROPIC_API_KEY)." };
  try {
    const league = await getLeague(slug);
    if (!league) return { ok: false, error: "Not found." };
    const reports = await listReports(league.id, r.data);
    if (!reports.length) return { ok: false, error: "No reports in that period." };
    const summary = await summarizeLeague(league, reports, r.data);
    return { ok: true, summary, count: reports.length };
  } catch (e) {
    console.error("generateSummaryAction", e);
    return { ok: false, error: "Couldn't write the report right now. Try again in a minute." };
  }
}
