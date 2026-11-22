"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentStudent, logout, type Student } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

export default function DashboardPage() {
  const router = useRouter();

  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadStudent() {
      try {
        const response = await getCurrentStudent();

        if (active) {
          setStudent(response.student);
        }
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }

        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load your dashboard.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadStudent();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    setLoggingOut(true);
    setError("");

    try {
      await logout();
      router.replace("/login");
    } catch {
      setError("Unable to sign out. Please try again.");
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p role="status" className="text-slate-600">
          Loading your dashboard...
        </p>
      </main>
    );
  }

  if (!student) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        {error && (
          <div className="rounded-xl bg-white p-6 text-center shadow-sm">
            <p role="alert" className="text-red-700">
              {error}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-white"
            >
              Try again
            </button>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5">
          <div>
            <p className="text-sm font-semibold text-indigo-600">
              Consultation LMS
            </p>
            <h1 className="text-xl font-bold text-slate-900">Student Portal</h1>
          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10">
        <h2 className="text-3xl font-bold text-slate-900">
          Hello, {student.firstName}!
        </h2>

        <p className="mt-2 text-slate-600">
          Manage your consultations and upcoming appointments.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-lg bg-red-50 p-4 text-red-700"
          >
            {error}
          </p>
        )}

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-2">
            <h3 className="text-lg font-semibold text-slate-900">
              My consultations
            </h3>

            <p className="mt-3 text-sm text-slate-600">
              Consultation booking and history will appear here.
            </p>

            <div className="mt-6 rounded-lg border border-dashed border-slate-300 p-8 text-center">
              <p className="font-medium text-slate-800">
                Consultation management coming next
              </p>

              <p className="mt-2 text-sm text-slate-500">
                You will be able to book, reschedule, cancel and update
                consultations.
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">My profile</h3>

            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="text-slate-500">Name</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  {student.firstName} {student.lastName}
                </dd>
              </div>

              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="mt-1 break-all font-medium text-slate-900">
                  {student.email}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </main>
  );
}
