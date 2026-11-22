import type { SupabaseClient } from "@supabase/supabase-js";

import { ConsultantAuthService } from "../auth/auth.service";
import { ConsultantConsultationsRepository } from "./consultations.repository";

export class ConsultantConsultationsService {
  private readonly authService: ConsultantAuthService;
  private readonly repository: ConsultantConsultationsRepository;

  constructor(supabase: SupabaseClient) {
    this.authService = new ConsultantAuthService(supabase);
    this.repository = new ConsultantConsultationsRepository(supabase);
  }

  async listAssignedConsultations() {
    const consultant = await this.authService.getCurrentConsultant();

    const consultations = await this.repository.listAssigned(consultant.id);

    const studentIds = [
      ...new Set(consultations.map((consultation) => consultation.student_id)),
    ];

    const students = await this.repository.findAssignedStudents(studentIds);

    const studentMap = new Map(
      students.map((student) => [student.id, student]),
    );

    return consultations.map((consultation) => {
      const student = studentMap.get(consultation.student_id);

      return {
        id: consultation.id,
        studentId: consultation.student_id,
        student: student
          ? {
              id: student.id,
              firstName: student.first_name,
              lastName: student.last_name,
              email: student.contact_email,
            }
          : null,
        reason: consultation.reason,
        scheduledAt: consultation.scheduled_at,
        status: consultation.status,
        createdAt: consultation.created_at,
        updatedAt: consultation.updated_at,
      };
    });
  }

  async completeConsultation(consultationId: string) {
    const consultant = await this.authService.getCurrentConsultant();

    const updated = await this.repository.completeAssigned(
      consultationId,
      consultant.id,
    );

    if (!updated) {
      return null;
    }

    return {
      id: updated.id,
      studentId: updated.student_id,
      reason: updated.reason,
      scheduledAt: updated.scheduled_at,
      status: updated.status,
      createdAt: updated.created_at,
      updatedAt: updated.updated_at,
    };
  }
}
