"use client";

import { useCallback, useEffect, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getConsultants,
  getConsultations,
  bookConsultation,
  rescheduleConsultation,
  cancelConsultation,
  type Consultant,
  type Consultation,
} from "@/lib/api/consultations";
import { ApiError } from "@/lib/api/client";

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getErrorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function ConsultationsPage() {
  const router = useRouter();

  const [consultants, setConsultants] = useState<Consultant[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [consultantId, setConsultantId] = useState("");
  const [reason, setReason] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [newScheduledAt, setNewScheduledAt] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        router.replace(`/login?next=${encodeURIComponent("/consultations")}`);
        return;
      }

      setError(getErrorMessage(err));
    },
    [router],
  );

  const loadData = useCallback(async () => {
    const [consultantResult, consultationResult] = await Promise.all([
      getConsultants(),
      getConsultations(),
    ]);

    setConsultants(consultantResult.consultants);
    setConsultations(consultationResult.consultations);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [consultantResult, consultationResult] = await Promise.all([
          getConsultants(),
          getConsultations(),
        ]);

        if (!active) return;

        setConsultants(consultantResult.consultants);
        setConsultations(consultationResult.consultations);
      } catch (err) {
        if (active) handleError(err);
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [handleError]);

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(Date.now());
    };

    updateTime();

    const interval = setInterval(updateTime, 60_000);

    return () => clearInterval(interval);
  }, []);

  async function handleBooking(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!consultantId || !reason.trim() || !scheduledAt) {
      setError("Please complete all booking fields.");
      return;
    }

    const date = new Date(scheduledAt);

    if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
      setError("Please select a future date and time.");
      return;
    }

    setSubmitting(true);

    try {
      await bookConsultation({
        consultantId,
        reason: reason.trim(),
        scheduledAt: date.toISOString(),
      });

      setConsultantId("");
      setReason("");
      setScheduledAt("");
      setSuccess("Consultation booked successfully.");

      await loadData();
    } catch (err) {
      handleError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReschedule(id: string) {
    setError("");
    setSuccess("");

    const date = new Date(newScheduledAt);

    const now = new Date();

    if (!Number.isFinite(date.getTime()) || date <= now) {
      setError("Please select a future date and time.");
      return;
    }

    setBusyId(id);

    try {
      await rescheduleConsultation(id, date.toISOString());
      setEditingId(null);
      setNewScheduledAt("");
      setSuccess("Consultation rescheduled successfully.");

      await loadData();
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this consultation?",
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setBusyId(id);

    try {
      await cancelConsultation(id);
      setSuccess("Consultation cancelled successfully.");
      await loadData();
    } catch (err) {
      handleError(err);
    } finally {
      setBusyId(null);
    }
  }

  const consultantNames = new Map(
    consultants.map((consultant) => [
      consultant.id,
      `${consultant.firstName} ${consultant.lastName}`,
    ]),
  );

  const sortedConsultations = [...consultations].sort(
    (a, b) =>
      new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <Link
          href="/dashboard"
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          Back to dashboard
        </Link>

        <h1 className="mt-4 text-3xl font-bold text-slate-900">
          My consultations
        </h1>

        <p className="mt-2 text-slate-600">
          Book a consultation and manage your appointments.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          {success}
        </div>
      )}

      {loading ? (
        <p role="status" className="text-slate-600">
          Loading consultations...
        </p>
      ) : (
        <div className="grid gap-8 lg:grid-cols-3">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1">
            <h2 className="text-xl font-semibold text-slate-900">
              Book a consultation
            </h2>

            <form onSubmit={handleBooking} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="consultant"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Consultant
                </label>

                <select
                  id="consultant"
                  required
                  value={consultantId}
                  onChange={(event) => setConsultantId(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-slate-900"
                >
                  <option value="">Select a consultant</option>

                  {consultants.map((consultant) => (
                    <option key={consultant.id} value={consultant.id}>
                      {consultant.firstName} {consultant.lastName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="reason"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Reason for consultation
                </label>

                <textarea
                  id="reason"
                  required
                  minLength={1}
                  maxLength={2000}
                  rows={4}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="What would you like help with?"
                  className="w-full rounded-lg border border-slate-300 px-3 py-3 text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="scheduledAt"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Date and time
                </label>

                <input
                  id="scheduledAt"
                  type="datetime-local"
                  required
                  value={scheduledAt}
                  onChange={(event) => setScheduledAt(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-3 text-slate-900"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Times use your device`&apos;`s local timezone.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting || consultants.length === 0}
                className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Booking..." : "Book consultation"}
              </button>

              {consultants.length === 0 && (
                <p className="text-sm text-amber-700">
                  No active consultants are currently available.
                </p>
              )}
            </form>
          </section>

          <section className="lg:col-span-2">
            <h2 className="mb-5 text-xl font-semibold text-slate-900">
              Consultation history
            </h2>

            {sortedConsultations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <p className="font-medium text-slate-800">
                  No consultations yet
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Use the booking form to schedule your first consultation.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {sortedConsultations.map((consultation) => {
                  const canModify =
                    consultation.status === "scheduled" &&
                    currentTime !== null &&
                    new Date(consultation.scheduledAt).getTime() > currentTime;

                  const isBusy = busyId === consultation.id;

                  return (
                    <article
                      key={consultation.id}
                      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {consultantNames.get(consultation.consultantId) ??
                              "Consultant"}
                          </h3>

                          <p className="mt-1 text-sm text-slate-600">
                            {formatDate(consultation.scheduledAt)}
                          </p>
                        </div>

                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">
                          {consultation.status}
                        </span>
                      </div>

                      <p className="mt-4 whitespace-pre-wrap break-words text-sm text-slate-700">
                        {consultation.reason}
                      </p>

                      {canModify && (
                        <div className="mt-5 border-t border-slate-100 pt-4">
                          {editingId === consultation.id ? (
                            <div className="space-y-3">
                              <label
                                htmlFor={`reschedule-${consultation.id}`}
                                className="block text-sm font-medium text-slate-700"
                              >
                                New date and time
                              </label>

                              <input
                                id={`reschedule-${consultation.id}`}
                                type="datetime-local"
                                value={newScheduledAt}
                                onChange={(event) =>
                                  setNewScheduledAt(event.target.value)
                                }
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                              />

                              <div className="flex flex-wrap gap-3">
                                <button
                                  type="button"
                                  disabled={isBusy || !newScheduledAt}
                                  onClick={() =>
                                    void handleReschedule(consultation.id)
                                  }
                                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                                >
                                  {isBusy ? "Saving..." : "Save changes"}
                                </button>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setEditingId(null);
                                    setNewScheduledAt("");
                                  }}
                                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
                                >
                                  Back
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-3">
                              <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() => {
                                  setEditingId(consultation.id);
                                  setNewScheduledAt("");
                                }}
                                className="rounded-lg border border-indigo-200 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
                              >
                                Reschedule
                              </button>

                              <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() =>
                                  void handleCancel(consultation.id)
                                }
                                className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                              >
                                {isBusy ? "Cancelling..." : "Cancel booking"}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
