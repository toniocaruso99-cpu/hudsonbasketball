import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Button, ButtonLink, Card, CardBody, CardHeader, CardTitle, EmptyState, PageSkeleton, cn } from "@/components/ui";
import { AdminSignIn } from "@/components/report/AdminSignIn";
import { RatingValue } from "@/components/report/RatingValue";
import { adminConfigured, isAdmin } from "@/lib/report/admin-auth";
import { getLeague, listReports } from "@/lib/report/repo";
import { averages, bySchool } from "@/lib/report/stats";
import { RATING_KEYS, RATING_META, formatDate, gameLabel } from "@/lib/report/types";
import { adminSignOutAction, setResolvedAction } from "./actions";

export const metadata: Metadata = { title: "Assigner dashboard" };

export default function AdminPage({ params }: PageProps<"/[league]/admin">) {
  return (
    <Suspense fallback={<PageSkeleton rows={4} />}>
      <Admin params={params} />
    </Suspense>
  );
}

async function Admin({ params }: Pick<PageProps<"/[league]/admin">, "params">) {
  const { league: slug } = await params;
  await connection();
  const league = await getLeague(slug);
  if (!league) notFound();
  if (!(await isAdmin())) return <AdminSignIn slug={league.slug} configured={adminConfigured()} />;

  const reports = await listReports(league.id);
  const avg = averages(reports);
  const schools = bySchool(reports);
  const open = reports.filter((r) => r.flags.length && !r.flagsResolved);
  const openHigh = open.filter((r) => r.flags.some((f) => f.level === "high")).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">{league.name}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Assigner dashboard</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/${league.slug}/admin/summary`} variant="primary">League report</ButtonLink>
          <ButtonLink href={`/${league.slug}`}>Referee form</ButtonLink>
          <form action={adminSignOutAction.bind(null, league.slug)}><Button type="submit" variant="ghost">Sign out</Button></form>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Tile label="Reports" value={String(reports.length)} />
        <Tile label="Open flags" value={String(open.length)} sub={openHigh ? `${openHigh} high` : undefined} tone={openHigh ? "bad" : open.length ? "warn" : undefined} />
        {RATING_KEYS.map((k) => (
          <Tile key={k} label={`${RATING_META[k].label} (avg)`} valueNode={<RatingValue v={avg[k]} />} />
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Needs attention</CardTitle><span className="text-xs text-fg-muted">{open.length} open</span></CardHeader>
        <CardBody className="flex flex-col divide-y divide-border p-0">
          {open.length === 0 ? <p className="p-4 text-sm text-fg-muted">Nothing open. Flags from new reports show up here.</p> : null}
          {open.map((r) => (
            <div key={r.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <Link href={`/${league.slug}/admin/r/${r.id}`} className="text-sm font-medium hover:underline">{gameLabel(r)}</Link>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {r.flags.map((f, i) => <Badge key={i} tone={f.level === "high" ? "bad" : "warn"}>{f.reason}</Badge>)}
                </div>
              </div>
              <form action={setResolvedAction.bind(null, league.slug, r.id, true)}>
                <Button type="submit" size="sm">Mark handled</Button>
              </form>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>By school</CardTitle><span className="text-xs text-fg-muted">table &amp; site as host · coaches &amp; players all games</span></CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-fg-muted">
              <tr className="border-b border-border">
                <th className="px-4 py-2 font-medium">School</th>
                <th className="px-2 py-2 font-medium">Games</th>
                <th className="px-2 py-2 font-medium">Coaches</th>
                <th className="px-2 py-2 font-medium">Players</th>
                <th className="px-2 py-2 font-medium">Table</th>
                <th className="px-2 py-2 font-medium">Site</th>
                <th className="px-2 py-2 font-medium">Incidents</th>
                <th className="px-4 py-2 font-medium">Open flags</th>
              </tr>
            </thead>
            <tbody>
              {schools.map((s) => (
                <tr key={s.school} className="border-b border-border last:border-0">
                  <td className="px-4 py-2 font-medium">{s.school}</td>
                  <td className="px-2 py-2 tabular-nums">{s.games}</td>
                  <td className="px-2 py-2"><RatingValue v={s.coaches} /></td>
                  <td className="px-2 py-2"><RatingValue v={s.players} /></td>
                  <td className="px-2 py-2"><RatingValue v={s.table} /></td>
                  <td className="px-2 py-2"><RatingValue v={s.site} /></td>
                  <td className="px-2 py-2 tabular-nums">{s.incidents}</td>
                  <td className={cn("px-4 py-2 tabular-nums", s.openFlags && "font-semibold text-bad-fg")}>{s.openFlags}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader><CardTitle>All reports</CardTitle></CardHeader>
        {reports.length === 0 ? (
          <CardBody><EmptyState title="No reports yet" description={`Share ${league.slug} with your referees.`} /></CardBody>
        ) : (
          <ul className="divide-y divide-border">
            {reports.map((r) => (
              <li key={r.id}>
                <Link href={`/${league.slug}/admin/r/${r.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{r.awayTeam} at {r.homeTeam}</p>
                    <p className="text-xs text-fg-muted">{formatDate(r.gameDate)} · {r.refereeName}{r.isSample ? " · sample" : ""}</p>
                  </div>
                  {r.flags.length ? <Badge tone={r.flagsResolved ? "neutral" : r.flags.some((f) => f.level === "high") ? "bad" : "warn"}>{r.flags.length} flag{r.flags.length === 1 ? "" : "s"}{r.flagsResolved ? " (handled)" : ""}</Badge> : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Tile({ label, value, valueNode, sub, tone }: { label: string; value?: string; valueNode?: ReactNode; sub?: string; tone?: "bad" | "warn" }) {
  return (
    <Card className={cn(tone === "bad" && "border-bad-border", tone === "warn" && "border-warn-border")}>
      <CardBody className="py-3">
        <p className="text-xs text-fg-muted">{label}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">{valueNode ?? value}</p>
        {sub ? <p className={cn("text-xs", tone === "bad" ? "text-bad-fg" : "text-fg-muted")}>{sub}</p> : null}
      </CardBody>
    </Card>
  );
}
