import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-3 py-10">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="text-sm text-fg-muted">That link doesn&apos;t go anywhere.</p>
      <ButtonLink href="/">Go to the home page</ButtonLink>
    </div>
  );
}
