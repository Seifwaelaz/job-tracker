import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";

/**
 * The logo and card chrome are prerendered into the static shell; the
 * session check streams in behind a Suspense boundary (Cache Components).
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-center text-lg font-semibold text-slate-900">
          Job Tracker
        </Link>
        <Suspense fallback={null}>
          <RedirectIfSignedIn />
        </Suspense>
        {children}
      </div>
    </main>
  );
}

/** Database-backed check (see proxy.ts for why this isn't done there). */
async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/dashboard");
  return null;
}
