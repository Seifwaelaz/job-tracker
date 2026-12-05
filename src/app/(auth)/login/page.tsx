import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

/** Fully static: `?next=` is read in the browser at submit time (see LoginForm). */
export default function LoginPage() {
  return (
    <Card>
      <h1 className="mb-6 text-xl font-semibold text-slate-900">Welcome back</h1>
      <LoginForm />
      <p className="mt-6 text-center text-sm text-slate-600">
        No account?{" "}
        <Link href="/signup" className="font-medium text-indigo-600 hover:text-indigo-500">
          Sign up
        </Link>
      </p>
    </Card>
  );
}
