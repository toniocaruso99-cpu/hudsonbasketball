import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-start gap-3 px-4 py-10 sm:px-6">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="text-sm text-fg-muted">That link doesn&apos;t go anywhere.</p>
      <ButtonLink href="/">Go to the home page</ButtonLink>
    </div>
  );
}
