import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Card, CardBody, CardHeader, CardTitle, EmptyState, PageSkeleton } from "@/components/ui";
import { communityNotes, getLeague } from "@/lib/report/repo";
import { formatDate } from "@/lib/report/types";

export const metadata: Metadata = { title: "Pre-game notes" };

export default function NotesPage({ params }: PageProps<"/[league]/notes">) {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <Notes params={params} />
    </Suspense>
  );
}

async function Notes({ params }: Pick<PageProps<"/[league]/notes">, "params">) {
  const { league: slug } = await params;
  await connection();
  const league = await getLeague(slug);
  if (!league) notFound();
  const notes = await communityNotes(league.id);
  const bySchool = new Map<string, typeof notes>();
  for (const n of notes) bySchool.set(n.school, [...(bySchool.get(n.school) ?? []), n]);
  const schools = [...bySchool.keys()].sort();

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link href={`/${league.slug}`} className="text-sm text-fg-muted hover:text-fg">← File a report</Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Pre-game notes</h1>
        <p className="mt-1 text-sm text-fg-muted">What crews told other referees about each site in {league.shortName}, newest first.</p>
      </div>
      {schools.length === 0 ? (
        <EmptyState title="No notes yet" description="Notes for other referees appear here once crews file reports." />
      ) : (
        schools.map((school) => (
          <Card key={school}>
            <CardHeader><CardTitle>{school}</CardTitle><span className="text-xs text-fg-muted">home site</span></CardHeader>
            <CardBody className="flex flex-col gap-3">
              {bySchool.get(school)!.slice(0, 5).map((n, i) => (
                <div key={i}>
                  <p className="text-xs text-fg-muted">{formatDate(n.gameDate)} vs {n.awayTeam}</p>
                  <p className="text-sm">{n.note}</p>
                </div>
              ))}
            </CardBody>
          </Card>
        ))
      )}
    </div>
  );
}
