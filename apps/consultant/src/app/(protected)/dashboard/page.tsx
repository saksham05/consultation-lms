import { getServerConsultant } from "@/lib/api/server";
import { redirect } from "next/navigation";
import LogoutButton from "./logout-button";
import ConsultationList from "./consultation-list";

export default async function ConsultantDashboard() {
  const consultant = await getServerConsultant();

  if (!consultant) {
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Consultant Dashboard
          </h1>

          <p className="mt-2 text-slate-600">
            Welcome, {consultant.firstName} {consultant.lastName}
          </p>

          <p className="mt-1 text-sm capitalize text-slate-500">
            Role: {consultant.role}
          </p>
        </div>

        <LogoutButton />
      </header>

      <section className="mt-10">
        <ConsultationList />
      </section>
    </main>
  );
}
