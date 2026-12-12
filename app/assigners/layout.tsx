import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteShell } from "@/components/SiteShell";

export const metadata: Metadata = {
  title: { default: "Assigners", template: "%s · Hudson Basketball Assigners" },
  description: "For Hudson Basketball assigners.",
};

// The assigners' own area. Every page and action in it checks isAdmin() itself.
export default function AssignersLayout({ children }: { children: ReactNode }) {
  return (
    <SiteShell
      home="/assigners"
      homeLabel="Assigner dashboard"
      menu={<span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-fg">Assigners</span>}
      footer={<><span className="font-semibold text-white">Hudson Basketball</span> · Assigners only. Please don&apos;t share this address with referees.</>}
    >
      {children}
    </SiteShell>
  );
}
