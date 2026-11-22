"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  completeConsultation,
  getAssignedConsultations,
  type AssignedConsultation,
} from "@/lib/api/consultations";
import { ApiError } from "@/lib/api/client";

export default function ConsultationList() {
  const [consultations, setConsultations] = useState<AssignedConsultation[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completingId, setCompletingId] = useState<string | null>(null);

  type StatusFilter = "all" | "scheduled" | "completed" | "cancelled";

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const counts = useMemo(
    () => ({
      all: consultations.length,
      scheduled: consultations.filter((item) => item.status === "scheduled")
        .length,
      completed: consultations.filter((item) => item.status === "completed")
        .length,
      cancelled: consultations.filter((item) => item.status === "cancelled")
        .length,
    }),
    [consultations],
  );

  const filteredConsultations = useMemo(
    () =>
      statusFilter === "all"
        ? consultations
        : consultations.filter((item) => item.status === statusFilter),
    [consultations, statusFilter],
  );

  const loadConsultations = useCallback(async () => {
    try {
      const result = await getAssignedConsultations();

      setConsultations(result.consultations);
      setError("");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to load consultations.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    getAssignedConsultations()
      .then((result) => {
        if (cancelled) return;

        setConsultations(result.consultations);
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;

        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load consultations.",
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleComplete(id: string) {
    if (
      !window.confirm(
        "Mark this consultation as completed? This action cannot be undone.",
      )
    ) {
      return;
    }

    setCompletingId(id);
    setError("");

    try {
      const result = await completeConsultation(id);

      setConsultations((current) =>
        current.map((item) => (item.id === id ? result.consultation : item)),
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to complete consultation.",
      );

      // Refresh in case another request changed its status.
      await loadConsultations();
    } finally {
      setCompletingId(null);
    }
  }

  if (loading) {
    return <p className="text-slate-600">Loading consultations...</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-slate-900">
          Assigned consultations
        </h2>

        <button
          type="button"
          onClick={() => void loadConsultations()}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          Refresh
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(
          [
            ["all", "Total"],
            ["scheduled", "Scheduled"],
            ["completed", "Completed"],
            ["cancelled", "Cancelled"],
          ] as const
        ).map(([status, label]) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            aria-pressed={statusFilter === status}
            className={`rounded-xl border p-4 text-left transition ${
              statusFilter === status
                ? "border-indigo-500 bg-indigo-50"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <p className="text-sm text-slate-600">{label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {counts[status]}
            </p>
          </button>
        ))}
      </div>

      <p className="text-sm text-slate-500">
        Showing {filteredConsultations.length} of {consultations.length}{" "}
        consultations
      </p>

      {filteredConsultations.length === 0 ? (
        <p className="text-slate-600">
          {consultations.length === 0
            ? "No consultations assigned to you yet."
            : `No ${statusFilter} consultations found.`}
        </p>
      ) : (
        <div className="space-y-3">
          {filteredConsultations.map((consultation) => (
            <article
              key={consultation.id}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">
                    {new Date(consultation.scheduledAt).toLocaleString(
                      "en-AU",
                      {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Australia/Melbourne",
                      },
                    )}
                  </p>

                  <p className="mt-2 whitespace-pre-wrap wrap-break-word text-sm text-slate-700">
                    {consultation.reason}
                  </p>

                  <div className="mt-3 rounded-lg bg-slate-50 p-3">
                    {consultation.student ? (
                      <>
                        <p className="font-medium text-slate-900">
                          {consultation.student.firstName}{" "}
                          {consultation.student.lastName}
                        </p>

                        <p className="mt-1 text-sm text-slate-600">
                          {consultation.student.email}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Student information unavailable
                      </p>
                    )}
                  </div>
                </div>

                <span className="rounded-full bg-slate-100 px-3 py-1 text-sm capitalize text-slate-700">
                  {consultation.status}
                </span>
              </div>

              {consultation.status === "scheduled" && (
                <div className="mt-4">
                  <button
                    type="button"
                    disabled={completingId !== null}
                    onClick={() => void handleComplete(consultation.id)}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                  >
                    {completingId === consultation.id
                      ? "Completing..."
                      : "Mark as Completed"}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
