import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/server/auth";
import { logout } from "../(auth)/actions";
import { PageSkeleton } from "./page-skeleton";

/**
 * The header is part of the static shell; the user's name and the page body
 * read the session, so they stream in behind Suspense boundaries.
 * Every page still calls `requireUser()` itself: the layout is not a security
 * boundary (layouts don't re-render on client navigation).
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/dashboard" className="font-semibold text-slate-900">
            Job Tracker
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Suspense fallback={null}>
              <UserName />
            </Suspense>
            <form action={logout}>
              <button type="submit" className="text-slate-600 hover:text-slate-900">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
    </div>
  );
}

async function UserName() {
  const user = await requireUser();
  return (
    <span className="hidden text-slate-600 sm:inline" data-testid="current-user">
      {user.name}
    </span>
  );
}
