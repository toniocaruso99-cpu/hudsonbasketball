import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Hudson Basketball", template: "%s · Hudson Basketball" },
  description: "Post-game reports for referees, organised for assigners and the league.",
  robots: { index: false, follow: false },
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000",
  ),
  // Link previews (texts, WhatsApp, email) show the badge.
  openGraph: { siteName: "Hudson Basketball", images: [{ url: "/badge.png", width: 512, height: 512 }] },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-bg font-sans text-fg print:bg-white">
        <header className="bg-brand-black text-white print:hidden">
          <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6">
            <Link href="/" aria-label="Hudson Basketball home" className="shrink-0">
              <Image src="/logo.png" alt="Hudson Basketball" width={1200} height={371} priority className="h-11 w-auto sm:h-14" />
            </Link>
            <nav className="flex items-center gap-1 text-sm font-medium">
              <Link href="/hcial" className="rounded-md px-2.5 py-1.5 text-white/80 hover:bg-white/10 hover:text-white">File a report</Link>
              <Link href="/hcial/admin" className="hidden rounded-md px-2.5 py-1.5 text-white/80 hover:bg-white/10 hover:text-white sm:block">Assigners</Link>
            </nav>
          </div>
          <div aria-hidden className="ref-stripes h-1.5" />
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        <footer className="bg-brand-black text-white/70 print:hidden">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-6 text-sm sm:px-6">
            <Image src="/badge.png" alt="" width={512} height={512} className="size-8" />
            <p>
              <span className="font-semibold text-white">Hudson Basketball</span> · Officials for the HCIAL. Questions about a report? Contact Dan &amp; Paolo.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
