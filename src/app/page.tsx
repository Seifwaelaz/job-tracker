import Link from "next/link";
import { buttonStyles } from "@/components/ui";

const FEATURES = [
  {
    title: "One place for every application",
    body: "Company, role, salary range, links and notes, instead of a spreadsheet you stop updating.",
  },
  {
    title: "A timeline for each opportunity",
    body: "Every status change is recorded, so you can see how long each stage takes.",
  },
  {
    title: "Know your numbers",
    body: "Response rate and pipeline counts show whether your applications are working.",
  },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4">
        <span className="font-semibold text-slate-900">Job Tracker</span>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/login" className="text-slate-600 hover:text-slate-900">
            Log in
          </Link>
          <Link href="/signup" className={buttonStyles.primary}>
            Get started
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-balance text-slate-900 sm:text-5xl">
          Run your job search like a project.
        </h1>
        <p className="mt-6 text-lg text-pretty text-slate-600">
          Track every application from wishlist to offer, see what&apos;s moving, and spend less
          time wondering where you stand.
        </p>
        <div className="mt-10 flex justify-center gap-3">
          <Link href="/signup" className={buttonStyles.primary}>
            Create a free account
          </Link>
          <Link href="/login" className={buttonStyles.secondary}>
            I have an account
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-6 px-4 pb-24 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <h2 className="font-semibold text-slate-900">{f.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{f.body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
