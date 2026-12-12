import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, PageSkeleton } from "@/components/ui";
import { isAdmin } from "@/lib/report/admin-auth";
import { LEAGUE_SLUG } from "@/lib/report/config";
import { getLeague, getReport } from "@/lib/report/repo";
import { INCIDENT_LABEL, RATING_KEYS, RATING_META, gameLabel } from "@/lib/report/types";
import { setResolvedAction } from "../../actions";

export const metadata: Metadata = { title: "Report" };

export default function ReportDetailPage({ params }: PageProps<"/assigners/r/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={4} />}>
      <Detail params={params} />
    </Suspense>
  );
}

const yn = (v: boolean | null) => (v === null ? "Not mentioned" : v ? "Yes" : "No");

async function Detail({ params }: Pick<PageProps<"/assigners/r/[id]">, "params">) {
  const { id } = await params;
  await connection();
  const league = await getLeague(LEAGUE_SLUG);
  if (!league) notFound();
  if (!(await isAdmin())) redirect("/assigners");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await getReport(league.id, id);
  if (!r) notFound();
  const access = { private: "Crew only", shared: "Students/others had access", unknown: "Not mentioned" }[r.lockerRoom.access];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/assigners" className="text-sm text-fg-muted hover:text-fg print:hidden">← Dashboard</Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">{gameLabel(r)}</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Filed by {r.refereeName} (<a className="hover:underline" href={`mailto:${r.refereeEmail}`}>{r.refereeEmail}</a>)
          {r.aiOrganized ? " · organised from voice/typed notes" : ""}{r.isSample ? " · sample" : ""}
        </p>
      </div>

      {r.flags.length ? (
        <Card className={r.flagsResolved ? "" : "border-bad-border"}>
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {r.flags.map((f, i) => <Badge key={i} tone={r.flagsResolved ? "neutral" : f.level === "high" ? "bad" : "warn"}>{f.reason}</Badge>)}
            </div>
            <form action={setResolvedAction.bind(null, r.id, !r.flagsResolved)} className="print:hidden">
              <Button type="submit" size="sm">{r.flagsResolved ? "Reopen" : "Mark handled"}</Button>
            </form>
          </CardBody>
        </Card>
      ) : null}

      <Card>
        <CardHeader><CardTitle>Ratings</CardTitle></CardHeader>
        <CardBody className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RATING_KEYS.map((k) => (
            <div key={k}>
              <p className="text-xs text-fg-muted">{RATING_META[k].label}</p>
              <p className="text-lg font-semibold tabular-nums">{r.ratings[k]}<span className="text-sm text-fg-muted">/5</span></p>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Unusual scenarios</CardTitle></CardHeader>
        <CardBody className="flex flex-col gap-2">
          {r.incidents.length === 0 ? <p className="text-sm text-fg-muted">None reported.</p> : null}
          {r.incidents.map((i, n) => (
            <div key={n} className="flex flex-col gap-1">
              <div className="flex gap-1.5">
                <Badge tone="neutral">{INCIDENT_LABEL[i.type]}</Badge>
                <Badge tone={i.severity === "high" ? "bad" : i.severity === "medium" ? "warn" : "neutral"}>{i.severity}</Badge>
              </div>
              <p className="text-sm">{i.description}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>The site</CardTitle></CardHeader>
        <CardBody className="flex flex-col gap-3 text-sm">
          <Row label="AD / site manager">{r.siteManager || <span className="text-fg-muted">Not mentioned</span>}</Row>
          <Row label="Locker room">{access} · locked: {yn(r.lockerRoom.locked)} · big enough: {yn(r.lockerRoom.adequate)}{r.lockerRoom.notes ? <><br />{r.lockerRoom.notes}</> : null}</Row>
          <Row label="Escort">walked out: {yn(r.escort.escorted)} · needed: {yn(r.escort.needed)}{r.escort.notes ? <><br />{r.escort.notes}</> : null}</Row>
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>For the board</CardTitle></CardHeader>
        <CardBody className="text-sm">{r.boardSummary || <span className="text-fg-muted">Nothing added.</span>}</CardBody>
      </Card>
      <Card>
        <CardHeader><CardTitle>Venue tips (shown to all referees)</CardTitle></CardHeader>
        <CardBody className="text-sm">{r.communityNotes || <span className="text-fg-muted">Nothing added.</span>}</CardBody>
      </Card>
      {r.rawNotes ? (
        <details className="rounded-xl border border-border bg-surface px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium">Referee&apos;s original notes</summary>
          <p className="mt-2 whitespace-pre-wrap text-fg-muted">{r.rawNotes}</p>
        </details>
      ) : null}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_1fr]">
      <p className="text-xs font-medium text-fg-muted sm:pt-0.5">{label}</p>
      <p>{children}</p>
    </div>
  );
}
