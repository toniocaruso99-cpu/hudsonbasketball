import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageSkeleton } from "@/components/ui";
import { LeagueSummaryView } from "@/components/report/LeagueSummaryView";
import { isAdmin } from "@/lib/report/admin-auth";
import { aiConfigured } from "@/lib/report/ai";
import { LEAGUE_SLUG } from "@/lib/report/config";
import { getLeague } from "@/lib/report/repo";

export const metadata: Metadata = { title: "League report" };

export default function SummaryPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <Summary />
    </Suspense>
  );
}

async function Summary() {
  await connection();
  const league = await getLeague(LEAGUE_SLUG);
  if (!league) notFound();
  if (!(await isAdmin())) redirect("/assigners");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const monthAgo = new Date(Date.parse(`${today}T00:00:00Z`) - 30 * 86_400_000).toISOString().slice(0, 10);
  return (
    <div className="flex flex-col gap-4">
      <div className="print:hidden">
        <Link href="/assigners" className="text-sm text-fg-muted hover:text-fg">← Dashboard</Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">League report</h1>
        <p className="mt-1 text-sm text-fg-muted">A written report to the {league.shortName} board from every game report in a period.</p>
      </div>
      <LeagueSummaryView leagueName={league.name} defaultFrom={monthAgo} defaultTo={today} aiEnabled={aiConfigured()} />
    </div>
  );
}
