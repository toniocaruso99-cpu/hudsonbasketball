"use client";

import { Button, Card, CardBody, Field, Select, Textarea, cn } from "@/components/ui";
import { INCIDENT_LABEL, INCIDENT_TYPES, SEVERITIES, type Incident, type Organized } from "@/lib/report/types";

type TriState = boolean | null;

function YesNo({ label, value, onChange }: { label: string; value: TriState; onChange: (v: TriState) => void }) {
  const opts: [TriState, string][] = [[true, "Yes"], [false, "No"], [null, "Not sure"]];
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="min-w-36 text-sm">{label}</span>
      <div className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5">
        {opts.map(([v, l]) => (
          <button key={l} type="button" aria-pressed={value === v} onClick={() => onChange(v)}
            className={cn("h-8 rounded-md px-3 text-sm font-medium", value === v ? "bg-surface text-fg shadow-sm ring-1 ring-border-strong" : "text-fg-muted hover:text-fg")}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

function Missing({ show }: { show: boolean }) {
  return show ? <span className="ml-2 rounded-full border border-warn-border bg-warn-bg px-2 py-0.5 text-xs font-medium text-warn-fg">Not mentioned: add?</span> : null;
}

/** The league's report questions, pre-filled from the referee's notes and fully editable. */
export function OrganizedEditor({ value, onChange, highlightMissing }: { value: Organized; onChange: (v: Organized) => void; highlightMissing: boolean }) {
  const set = <K extends keyof Organized>(k: K, v: Organized[K]) => onChange({ ...value, [k]: v });
  const setIncident = (i: number, patch: Partial<Incident>) =>
    set("incidents", value.incidents.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const lr = value.lockerRoom, es = value.escort;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardBody className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">Unusual scenarios</h2>
          <p className="-mt-2 text-xs text-fg-muted">Upgraded fouls, fan control, delay of game, etc.</p>
          {value.incidents.length === 0 ? <p className="text-sm text-fg-muted">None reported.</p> : null}
          {value.incidents.map((inc, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-lg border border-border p-3">
              <div className="flex flex-wrap gap-2">
                <Select aria-label="Type" value={inc.type} onChange={(e) => setIncident(i, { type: e.target.value as Incident["type"] })} className="w-auto">
                  {INCIDENT_TYPES.map((t) => <option key={t} value={t}>{INCIDENT_LABEL[t]}</option>)}
                </Select>
                <Select aria-label="Severity" value={inc.severity} onChange={(e) => setIncident(i, { severity: e.target.value as Incident["severity"] })} className="w-auto">
                  {SEVERITIES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)} severity</option>)}
                </Select>
                <Button variant="ghost" size="sm" className="ml-auto" onClick={() => set("incidents", value.incidents.filter((_, j) => j !== i))}>Remove</Button>
              </div>
              <Textarea aria-label="What happened" value={inc.description} onChange={(e) => setIncident(i, { description: e.target.value })} rows={2} />
            </div>
          ))}
          <div>
            <Button size="sm" onClick={() => set("incidents", [...value.incidents, { type: "other", severity: "low", description: "" }])}>+ Add an incident</Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="flex flex-col gap-4">
          <h2 className="text-base font-semibold">The site</h2>
          <Field label={<>Was the Athletic Director and/or Game Site Manager helpful?<Missing show={highlightMissing && !value.siteManager.trim()} /></>} htmlFor="gr-sm">
            <Textarea id="gr-sm" value={value.siteManager} onChange={(e) => set("siteManager", e.target.value)} rows={2} />
          </Field>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Locker room<Missing show={highlightMissing && lr.access === "unknown" && lr.locked === null && lr.adequate === null && !lr.notes.trim()} /></p>
            <div role="group" aria-label="Locker room access" className="flex flex-wrap items-center gap-2">
              <span className="min-w-36 text-sm">Access</span>
              <div className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5">
                {([["private", "Crew only"], ["shared", "Students/others had access"], ["unknown", "Not sure"]] as const).map(([v, l]) => (
                  <button key={v} type="button" aria-pressed={lr.access === v} onClick={() => set("lockerRoom", { ...lr, access: v })}
                    className={cn("h-8 rounded-md px-3 text-sm font-medium", lr.access === v ? "bg-surface text-fg shadow-sm ring-1 ring-border-strong" : "text-fg-muted hover:text-fg")}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <YesNo label="Locked?" value={lr.locked} onChange={(v) => set("lockerRoom", { ...lr, locked: v })} />
            <YesNo label="Big enough / usable?" value={lr.adequate} onChange={(v) => set("lockerRoom", { ...lr, adequate: v })} />
            <Textarea aria-label="Locker room notes" placeholder="Notes (optional)" value={lr.notes} onChange={(e) => set("lockerRoom", { ...lr, notes: e.target.value })} rows={1} />
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Escort after the game<Missing show={highlightMissing && es.escorted === null && es.needed === null && !es.notes.trim()} /></p>
            <YesNo label="Walked out to your car?" value={es.escorted} onChange={(v) => set("escort", { ...es, escorted: v })} />
            <YesNo label="Did you feel it was needed?" value={es.needed} onChange={(v) => set("escort", { ...es, needed: v })} />
            <Textarea aria-label="Escort notes" placeholder="Notes (optional)" value={es.notes} onChange={(e) => set("escort", { ...es, notes: e.target.value })} rows={1} />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="flex flex-col gap-4">
          <Field label={<>Summary for the league board<Missing show={highlightMissing && !value.boardSummary.trim()} /></>} htmlFor="gr-bs" hint="Good or bad news the board should know, to help the league improve.">
            <Textarea id="gr-bs" value={value.boardSummary} onChange={(e) => set("boardSummary", e.target.value)} rows={3} />
          </Field>
          <Field label="Venue tips for other referees" htmlFor="gr-cn" hint="Venue and table only: parking, entrance, locker room, shot clock, scorer. Nothing about coaches or players.">
            <Textarea id="gr-cn" value={value.communityNotes} onChange={(e) => set("communityNotes", e.target.value)} rows={2} />
          </Field>
        </CardBody>
      </Card>
    </div>
  );
}
