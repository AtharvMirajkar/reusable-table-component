import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-8 px-4">
        <div className="flex flex-col items-center gap-6 text-center">
          <h1 className="text-4xl font-bold tracking-tight">
            Server-Driven Data Table
          </h1>
          <p className="max-w-md text-lg text-muted-foreground">
            A reusable, production-ready server-driven table component with URL state
            management, server-side pagination, sorting, filtering, and more.
          </p>
        </div>
        <div className="flex gap-4">
          <Button asChild size="lg">
            <Link href="/users">View Example</Link>
          </Button>
        </div>
        <div className="mt-8 rounded-lg border bg-card p-6 text-left">
          <h2 className="mb-4 text-xl font-semibold">Features</h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>✓ Server-side pagination, sorting, and filtering</li>
            <li>✓ URL-driven state management</li>
            <li>✓ Debounced search</li>
            <li>✓ Column visibility toggle</li>
            <li>✓ Row selection and bulk actions</li>
            <li>✓ Expandable rows</li>
            <li>✓ Loading and background refetch states</li>
            <li>✓ Custom filters via props</li>
            <li>✓ TanStack Query integration</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
