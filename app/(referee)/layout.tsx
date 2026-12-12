import type { ReactNode } from "react";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

// What referees see. Never link to /assigners from here: that area is only for the assigners.
export default function RefereeLayout({ children }: { children: ReactNode }) {
  const link = "rounded-md px-2.5 py-1.5 text-white/80 hover:bg-white/10 hover:text-white";
  return (
    <SiteShell
      home="/"
      homeLabel="Hudson Basketball home"
      menu={
        <nav className="flex items-center gap-1 text-sm font-medium">
          <Link href="/hcial" className={link}>File a report</Link>
          <Link href="/hcial/notes" className={`hidden sm:block ${link}`}>Pre-game notes</Link>
        </nav>
      }
      footer={<><span className="font-semibold text-white">Hudson Basketball</span> · Officials for the HCIAL. Questions about a report? Contact Dan &amp; Paolo.</>}
    >
      {children}
    </SiteShell>
  );
}
