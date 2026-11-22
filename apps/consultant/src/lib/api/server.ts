import "server-only";

import { cookies } from "next/headers";

import type { Consultant } from "./auth";

export async function getServerConsultant(): Promise<Consultant | null> {
  const cookieStore = await cookies();

  const cookieHeader = cookieStore
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");

  const apiOrigin = process.env.API_INTERNAL_URL ?? "http://localhost:3002";

  const response = await fetch(`${apiOrigin}/api/consultant/auth/me`, {
    headers: {
      Cookie: cookieHeader,
    },
    cache: "no-store",
  });

  if (response.status === 401 || response.status === 403) {
    return null;
  }

  if (!response.ok) {
    throw new Error("Unable to verify consultant session");
  }

  const data = (await response.json()) as {
    consultant: Consultant;
  };

  return data.consultant;
}
