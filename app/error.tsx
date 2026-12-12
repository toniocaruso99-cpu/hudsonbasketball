"use client";

import { Button } from "@/components/ui";

export default function ReportError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto mt-10 max-w-md rounded-xl border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
      <h1 className="text-base font-semibold">Something went wrong</h1>
      <p className="mt-1 text-sm text-fg-muted">Hudson Basketball couldn&apos;t load right now. Nothing you typed was sent. Try again in a moment.</p>
      <Button className="mt-5" onClick={reset}>Try again</Button>
    </div>
  );
}
