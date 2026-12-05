import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { getApplication } from "@/server/repositories/applications";
import { Card } from "@/components/ui";
import { ApplicationForm } from "../../application-form";
import { updateApplicationAction } from "../../actions";

export const metadata: Metadata = { title: "Edit application" };

export default async function EditApplicationPage({
  params,
}: PageProps<"/applications/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser();
  const app = await getApplication(await getDb(), user.id, id);
  if (!app) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">
        Edit {app.role} at {app.company}
      </h1>
      <Card>
        <ApplicationForm
          action={updateApplicationAction.bind(null, app.id)}
          defaults={{
            company: app.company,
            role: app.role,
            status: app.status,
            appliedOn: app.appliedOn,
            url: app.url,
            location: app.location,
            salaryMin: app.salaryMin,
            salaryMax: app.salaryMax,
            notes: app.notes,
          }}
          submitLabel="Save changes"
          cancelHref={`/applications/${app.id}`}
        />
      </Card>
    </div>
  );
}
