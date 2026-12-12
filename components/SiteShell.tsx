import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

/** Branded header, page body and footer. Referee and assigner areas pass their own home link, menu and footer text. */
export function SiteShell({ home, homeLabel, menu, footer, children }: {
  home: "/" | "/assigners"; homeLabel: string; menu: ReactNode; footer: ReactNode; children: ReactNode;
}) {
  return (
    <>
      <header className="bg-brand-black text-white print:hidden">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6">
          <Link href={home} aria-label={homeLabel} className="shrink-0">
            <Image src="/logo.png" alt="Hudson Basketball" width={1200} height={371} priority className="h-11 w-auto sm:h-14" />
          </Link>
          {menu}
        </div>
        <div aria-hidden className="ref-stripes h-1.5" />
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      <footer className="bg-brand-black text-white/70 print:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-6 text-sm sm:px-6">
          <Image src="/badge.png" alt="" width={512} height={512} className="size-8" />
          <p>{footer}</p>
        </div>
      </footer>
    </>
  );
}
