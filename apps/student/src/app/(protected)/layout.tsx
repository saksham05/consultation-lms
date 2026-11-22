import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerStudent } from "@/lib/api/server";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const student = await getServerStudent();

  if (!student) {
    const headerStore = await headers();

    const requestedPath =
      headerStore.get("x-student-request-path") ?? "/dashboard";

    // Validate the path before including it in the redirect.
    const isAllowedPath =
      requestedPath === "/dashboard" ||
      requestedPath.startsWith("/dashboard/") ||
      requestedPath.startsWith("/dashboard?") ||
      requestedPath === "/consultations" ||
      requestedPath.startsWith("/consultations/") ||
      requestedPath.startsWith("/consultations?");

    const safePath = isAllowedPath ? requestedPath : "/dashboard";

    redirect(`/login?next=${encodeURIComponent(safePath)}`);
  }

  return <div className="min-h-screen bg-slate-50">{children}</div>;
}
