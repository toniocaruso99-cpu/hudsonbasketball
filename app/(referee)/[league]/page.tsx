import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageSkeleton } from "@/components/ui";
import { ReportForm } from "@/components/report/ReportForm";
import { aiConfigured } from "@/lib/report/ai";
import { getLeague, listRecentGames } from "@/lib/report/repo";

export const metadata: Metadata = { title: "File a report" };

export default function LeagueReportPage({ params }: PageProps<"/[league]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={4} />}>
      <LeagueReport params={params} />
    </Suspense>
  );
}

/** The date and hour where the league plays (US Eastern). */
function leagueNow(): { today: string; hour: number } {
  const now = new Date();
  const timeZone = "America/New_York";
  return {
    today: new Intl.DateTimeFormat("en-CA", { timeZone }).format(now),
    hour: Number(new Intl.DateTimeFormat("en-US", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(now)),
  };
}

async function LeagueReport({ params }: Pick<PageProps<"/[league]">, "params">) {
  const { league: slug } = await params;
  await connection();
  const league = await getLeague(slug);
  if (!league) notFound();
  const { today, hour } = leagueNow();
  const games = await listRecentGames(league.id, today);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">{league.name}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Game report</h1>
        {league.intro ? <p className="mt-2 text-sm text-fg-muted">{league.intro}</p> : null}
        <p className="mt-2 text-sm">
          <Link href={`/${league.slug}/notes`} className="font-medium text-accent-ink hover:underline">
            Heading to a game? Read what other crews said about the site →
          </Link>
        </p>
      </div>
      <ReportForm slug={league.slug} games={games} today={today} hour={hour} aiEnabled={aiConfigured()} />
    </div>
  );
}
