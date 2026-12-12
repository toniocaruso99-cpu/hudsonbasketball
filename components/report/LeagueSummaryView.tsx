"use client";

import { useState, useTransition } from "react";
import { Alert, Button, Card, CardBody, Field, Input } from "@/components/ui";
import { generateSummaryAction } from "@/app/[league]/admin/actions";
import type { LeagueSummary } from "@/lib/report/ai";
import { formatDate } from "@/lib/report/types";

export function LeagueSummaryView({ slug, leagueName, defaultFrom, defaultTo, aiEnabled }: {
  slug: string; leagueName: string; defaultFrom: string; defaultTo: string; aiEnabled: boolean;
}) {
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [result, setResult] = useState<{ summary: LeagueSummary; count: number; from: string; to: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function generate() {
    setError(null);
    startTransition(async () => {
      const res = await generateSummaryAction(slug, { from, to });
      if (res.ok) setResult({ summary: res.summary, count: res.count, from, to });
      else setError(res.error);
    });
  }

  const s = result?.summary;
  return (
    <>
      <Card className="print:hidden">
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field label="From" htmlFor="gr-from"><Input id="gr-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To" htmlFor="gr-to"><Input id="gr-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <Button variant="primary" onClick={generate} disabled={pending || !aiEnabled}>{pending ? "Writing the report… (about a minute)" : result ? "Write it again" : "Write the report"}</Button>
          {s ? <Button onClick={() => window.print()}>Print / save PDF</Button> : null}
        </CardBody>
      </Card>
      {!aiEnabled ? <Alert tone="warn" className="print:hidden">AI isn&apos;t set up on this site yet (ANTHROPIC_API_KEY).</Alert> : null}
      {error ? <Alert tone="bad" className="print:hidden">{error}</Alert> : null}

      {s && result ? (
        <article className="rounded-xl border border-border bg-surface p-6 shadow-sm print:border-0 print:p-0 print:shadow-none">
          <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">{leagueName} · Referee report</p>
          <p className="text-xs text-fg-muted">{formatDate(result.from)} to {formatDate(result.to)} · {result.count} game report{result.count === 1 ? "" : "s"}</p>
          <h2 className="mt-3 text-xl font-semibold tracking-tight text-balance">{s.headline}</h2>
          <p className="mt-3 text-sm leading-relaxed">{s.overview}</p>

          {s.concerns.length ? (
            <section className="mt-6">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">Concerns and recommended actions</h3>
              <ol className="mt-2 flex flex-col gap-3">
                {s.concerns.map((c, i) => (
                  <li key={i} className="rounded-lg border border-border p-3 text-sm">
                    <p className="font-semibold">{c.school}</p>
                    <p className="mt-1">{c.issue}</p>
                    <p className="mt-1 text-fg-muted"><span className="font-medium text-fg">Recommendation:</span> {c.recommendation}</p>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {s.highlights.length ? (
            <section className="mt-6">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">Highlights</h3>
              <ul className="mt-2 list-disc pl-5 text-sm leading-relaxed">{s.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>
            </section>
          ) : null}

          {s.schools.length ? (
            <section className="mt-6">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">By school</h3>
              <dl className="mt-2 flex flex-col gap-3 text-sm">
                {s.schools.map((x) => (
                  <div key={x.school}><dt className="font-semibold">{x.school}</dt><dd className="mt-0.5 leading-relaxed">{x.summary}</dd></div>
                ))}
              </dl>
            </section>
          ) : null}

          {s.recommendations.length ? (
            <section className="mt-6">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">League-wide recommendations</h3>
              <ol className="mt-2 list-decimal pl-5 text-sm leading-relaxed">{s.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ol>
            </section>
          ) : null}
          <p className="mt-8 text-xs text-fg-muted">Prepared from referee game reports. Drafted with AI; reviewed by the assigners before sending.</p>
        </article>
      ) : null}
    </>
  );
}
