import type { SupabaseClient } from "@supabase/supabase-js";

export class ConsultationBookingError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ConsultationBookingError";
  }
}

export type ConsultantRecord = {
  id: string;
  first_name: string;
  last_name: string;
};

export type ConsultationRecord = {
  id: string;
  student_id: string;
  consultant_id: string;
  reason: string;
  scheduled_at: string;
  status: "scheduled" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
};

export type CreateConsultationRecord = {
  studentId: string;
  consultantId: string;
  reason: string;
  scheduledAt: string;
};

export class StudentConsultationsRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listConsultants(): Promise<ConsultantRecord[]> {
    const { data, error } = await this.supabase
      .from("consultants")
      .select("id, first_name, last_name")
      .eq("is_active", true)
      .order("first_name", { ascending: true })
      .order("last_name", { ascending: true });

    if (error) {
      console.error("Failed to list consultants", {
        code: error.code,
      });
      throw new Error("Failed to retrieve consultants");
    }

    return data ?? [];
  }

  async listStudentConsultations(
    studentId: string,
  ): Promise<ConsultationRecord[]> {
    const { data, error } = await this.supabase
      .from("consultations")
      .select(
        "id, student_id, consultant_id, reason, scheduled_at, status, created_at, updated_at",
      )
      .eq("student_id", studentId)
      .order("scheduled_at", { ascending: false });

    if (error) {
      console.error("Failed to list consultations", {
        code: error.code,
      });
      throw new Error("Failed to retrieve consultations");
    }

    return (data ?? []) as ConsultationRecord[];
  }

  async findActiveConsultant(consultantId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("consultants")
      .select("id")
      .eq("id", consultantId)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      console.error("Consultant lookup failed", {
        code: error.code,
      });
      throw new Error("Failed to verify consultant");
    }

    return data !== null;
  }

  async createConsultation(
    input: CreateConsultationRecord,
  ): Promise<ConsultationRecord> {
    const { data, error } = await this.supabase
      .from("consultations")
      .insert({
        student_id: input.studentId,
        consultant_id: input.consultantId,
        reason: input.reason,
        scheduled_at: input.scheduledAt,
      })
      .select(
        "id, student_id, consultant_id, reason, scheduled_at, status, created_at, updated_at",
      )
      .single();

    if (error) {
      console.error("Consultation insert failed", {
        code: error.code,
      });

      // RLS or a database constraint rejected the booking.
      if (
        error.code === "42501" ||
        error.code === "23514" ||
        error.code === "23503"
      ) {
        throw new ConsultationBookingError(
          "Booking is not permitted. Check the consultant and scheduled time.",
          400,
        );
      }

      throw new Error("Failed to create consultation");
    }

    return data as ConsultationRecord;
  }

  async rescheduleConsultation(
    studentId: string,
    consultationId: string,
    scheduledAt: string,
  ): Promise<ConsultationRecord | null> {
    const { data, error } = await this.supabase
      .from("consultations")
      .update({ scheduled_at: scheduledAt })
      .eq("id", consultationId)
      .eq("student_id", studentId)
      .eq("status", "scheduled")
      .gt("scheduled_at", new Date().toISOString())
      .select(
        "id, student_id, consultant_id, reason, scheduled_at, status, created_at, updated_at",
      )
      .maybeSingle();

    if (error) {
      console.error("Consultation reschedule failed", {
        code: error.code,
      });
      throw new Error("Failed to reschedule consultation");
    }

    return data as ConsultationRecord | null;
  }

  async cancelConsultation(
    studentId: string,
    consultationId: string,
  ): Promise<ConsultationRecord | null> {
    const { data, error } = await this.supabase
      .from("consultations")
      .update({ status: "cancelled" })
      .eq("id", consultationId)
      .eq("student_id", studentId)
      .eq("status", "scheduled")
      .gt("scheduled_at", new Date().toISOString())
      .select(
        "id, student_id, consultant_id, reason, scheduled_at, status, created_at, updated_at",
      )
      .maybeSingle();

    if (error) {
      console.error("Consultation cancellation failed", {
        code: error.code,
      });
      throw new Error("Failed to cancel consultation");
    }

    return data as ConsultationRecord | null;
  }
}
