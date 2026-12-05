import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { ApplicationForm } from "../application-form";
import { createApplicationAction } from "../actions";

export const metadata: Metadata = { title: "New application" };

export default function NewApplicationPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">New application</h1>
      <Card>
        <ApplicationForm
          action={createApplicationAction}
          submitLabel="Add application"
          cancelHref="/dashboard"
        />
      </Card>
    </div>
  );
}
