import Image from "next/image";
import { ButtonLink, Card, CardBody } from "@/components/ui";

const STEPS: [string, string, string][] = [
  ["1", "Pick your game", "Tonight's games are already on screen. Tap yours."],
  ["2", "Rate it", "Four quick taps: coaches, players, table and site."],
  ["3", "Talk", "Say how it went on the way to the car. Check the report we write for you and send."],
];

export default function Home() {
  return (
    <div className="flex flex-col gap-8">
      <section className="-mx-4 -mt-6 overflow-hidden bg-brand-black text-white sm:mx-0 sm:mt-0 sm:rounded-2xl">
        <div className="flex flex-col items-center gap-6 px-6 py-10 text-center sm:flex-row sm:px-10 sm:text-left">
          <Image src="/badge.png" alt="" width={512} height={512} priority className="size-28 shrink-0 sm:size-36" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">HCIAL Varsity Basketball</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">Every game, reported.</h1>
            <p className="mt-3 text-sm text-white/75 sm:text-base">
              Post-game reports that write themselves. Speak your notes, and Hudson Basketball turns them into a finished report.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
              <ButtonLink href="/hcial" variant="primary" className="font-semibold">File a report</ButtonLink>
              <ButtonLink href="/hcial/notes" className="border-white/20 bg-white/5 text-white hover:bg-white/15">Pre-game notes</ButtonLink>
            </div>
          </div>
        </div>
        <div aria-hidden className="ref-stripes h-2" />
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {STEPS.map(([n, t, d]) => (
          <Card key={t}>
            <CardBody>
              <span className="grid size-7 place-items-center rounded-full bg-accent text-sm font-bold text-accent-fg">{n}</span>
              <p className="mt-3 font-semibold">{t}</p>
              <p className="mt-1 text-sm text-fg-muted">{d}</p>
            </CardBody>
          </Card>
        ))}
      </section>
    </div>
  );
}
