import type { SupabaseClient } from "@supabase/supabase-js";

export type AssignedConsultationRecord = {
  id: string;
  student_id: string;
  consultant_id: string;
  reason: string;
  scheduled_at: string;
  status: "scheduled" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
};

export type AssignedStudentRecord = {
  id: string;
  first_name: string;
  last_name: string;
  contact_email: string;
};

export class ConsultantConsultationsRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listAssigned(
    consultantId: string,
  ): Promise<AssignedConsultationRecord[]> {
    const { data, error } = await this.supabase
      .from("consultations")
      .select(
        "id, student_id, consultant_id, reason, scheduled_at, status, created_at, updated_at",
      )
      .eq("consultant_id", consultantId)
      .order("scheduled_at", { ascending: false });

    if (error) {
      console.error("Failed to retrieve assigned consultations", {
        code: error.code,
      });
      throw new Error("Failed to retrieve assigned consultations");
    }

    return (data ?? []) as AssignedConsultationRecord[];
  }

  async completeAssigned(
    consultationId: string,
    consultantId: string,
  ): Promise<AssignedConsultationRecord | null> {
    const { data, error } = await this.supabase
      .from("consultations")
      .update({ status: "completed" })
      .eq("id", consultationId)
      .eq("consultant_id", consultantId)
      .eq("status", "scheduled")
      .select(
        "id, student_id, consultant_id, reason, scheduled_at, status, created_at, updated_at",
      )
      .maybeSingle();

    if (error) {
      console.error("Failed to complete consultation", {
        code: error.code,
      });

      throw new Error("Failed to complete consultation");
    }

    return data as AssignedConsultationRecord | null;
  }

  async findAssignedStudents(
    studentIds: string[],
  ): Promise<AssignedStudentRecord[]> {
    if (studentIds.length === 0) {
      return [];
    }

    const { data, error } = await this.supabase
      .from("students")
      .select("id, first_name, last_name, contact_email")
      .in("id", studentIds);

    if (error) {
      console.error("Failed to retrieve assigned students", {
        code: error.code,
      });

      throw new Error("Failed to retrieve assigned students");
    }

    return (data ?? []) as AssignedStudentRecord[];
  }
}
