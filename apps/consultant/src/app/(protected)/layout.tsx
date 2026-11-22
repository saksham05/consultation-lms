import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getServerConsultant } from "@/lib/api/server";
import { getSafeRedirectPath } from "@/lib/auth/redirect";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const consultant = await getServerConsultant();

  if (!consultant) {
    const headersList = await headers();

    const requestedPath = getSafeRedirectPath(
      headersList.get("x-consultant-request-path"),
    );

    redirect(`/login?next=${encodeURIComponent(requestedPath)}`);
  }

  return <>{children}</>;
}
