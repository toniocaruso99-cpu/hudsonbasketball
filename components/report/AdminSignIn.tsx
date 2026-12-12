"use client";

import { useActionState } from "react";
import { Alert, Button, Card, CardBody, Field, Input } from "@/components/ui";
import { adminSignInAction } from "@/app/[league]/admin/actions";

export function AdminSignIn({ slug, configured }: { slug: string; configured: boolean }) {
  const [error, action, pending] = useActionState(adminSignInAction.bind(null, slug), null);
  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardBody>
        <form action={action} className="flex flex-col gap-4">
          <div>
            <h1 className="text-lg font-semibold">Assigner dashboard</h1>
            <p className="mt-1 text-sm text-fg-muted">Enter the assigner passcode.</p>
          </div>
          {!configured ? <Alert tone="warn">No passcode is set up yet (REPORT_ADMIN_PASSCODE).</Alert> : null}
          <Field label="Passcode" htmlFor="gr-pass" error={error ?? undefined}>
            <Input id="gr-pass" name="passcode" type="password" autoComplete="current-password" required aria-invalid={!!error} />
          </Field>
          <Button type="submit" variant="primary" disabled={pending || !configured}>{pending ? "Checking…" : "Open dashboard"}</Button>
        </form>
      </CardBody>
    </Card>
  );
}
