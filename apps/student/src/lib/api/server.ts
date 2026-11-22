import "server-only";

import { cookies } from "next/headers";
import type { Student } from "./auth";

export async function getServerStudent(): Promise<Student | null> {
  const cookieStore = await cookies();

  const cookieHeader = cookieStore
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");

  const apiUrl = process.env.API_INTERNAL_URL ?? "http://localhost:3002";

  const response = await fetch(`${apiUrl}/api/student/auth/me`, {
    method: "GET",
    headers: {
      Cookie: cookieHeader,
    },
    cache: "no-store",
  });

  if (response.status === 401 || response.status === 403) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Failed to verify student session: ${response.status}`);
  }

  const data = (await response.json()) as {
    student: Student;
  };

  return data.student;
}
