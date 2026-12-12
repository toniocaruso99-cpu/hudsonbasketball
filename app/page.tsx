import { ButtonLink, Card, CardBody } from "@/components/ui";

export default function Home() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">Post-game reports that write themselves</h1>
        <p className="mt-2 text-sm text-fg-muted">
          Referees tap four ratings and talk for a minute on the way to the car. The notes are organised into the league&apos;s
          report, safety issues are flagged to the assigners straight away, and the league report is one click.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Referees", "Pick the game, tap ratings, speak. Check the organised report and send."],
          ["Assigners", "Flags, ratings by school and every report in one place."],
          ["League", "A written report for any period, ready to send to the board."],
        ].map(([t, d]) => (
          <Card key={t}><CardBody><p className="text-sm font-semibold">{t}</p><p className="mt-1 text-sm text-fg-muted">{d}</p></CardBody></Card>
        ))}
      </div>
      <Card>
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">HCIAL Varsity Basketball</p>
            <p className="text-sm text-fg-muted">This season&apos;s schedule, game reports and pre-game notes.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/hcial" variant="primary">File a report</ButtonLink>
            <ButtonLink href="/hcial/admin">Assigner dashboard</ButtonLink>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
