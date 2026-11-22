import type { SupabaseClient } from "@supabase/supabase-js";
import { StudentAuthService } from "../auth/auth.service";
import { StudentConsultationsRepository } from "./consultations.repository";
import { ConsultationBookingError } from "./consultations.repository";
import { CreateConsultationRequest } from "./consultations.schema";
import type { RescheduleConsultationRequest } from "./consultations.schema";

export class StudentConsultationsService {
  private readonly authService: StudentAuthService;
  private readonly repository: StudentConsultationsRepository;

  constructor(private readonly supabase: SupabaseClient) {
    this.authService = new StudentAuthService(supabase);
    this.repository = new StudentConsultationsRepository(supabase);
  }

  async listConsultants() {
    // Authenticate and verify an active student profile.
    await this.authService.getCurrentStudent();

    const consultants = await this.repository.listConsultants();

    return consultants.map((consultant) => ({
      id: consultant.id,
      firstName: consultant.first_name,
      lastName: consultant.last_name,
    }));
  }

  async listConsultations() {
    const student = await this.authService.getCurrentStudent();

    const consultations = await this.repository.listStudentConsultations(
      student.id,
    );

    return consultations.map((consultation) => ({
      id: consultation.id,
      consultantId: consultation.consultant_id,
      reason: consultation.reason,
      scheduledAt: consultation.scheduled_at,
      status: consultation.status,
      createdAt: consultation.created_at,
      updatedAt: consultation.updated_at,
    }));
  }

  async bookConsultation(input: CreateConsultationRequest) {
    const student = await this.authService.getCurrentStudent();

    const scheduledDate = new Date(input.scheduledAt);

    if (
      !Number.isFinite(scheduledDate.getTime()) ||
      scheduledDate.getTime() <= Date.now()
    ) {
      throw new ConsultationBookingError(
        "Please select a future date and time.",
        400,
      );
    }

    const consultantExists = await this.repository.findActiveConsultant(
      input.consultantId,
    );

    if (!consultantExists) {
      throw new ConsultationBookingError(
        "Selected consultant is unavailable.",
        400,
      );
    }

    const consultation = await this.repository.createConsultation({
      studentId: student.id,
      consultantId: input.consultantId,
      reason: input.reason,
      scheduledAt: scheduledDate.toISOString(),
    });

    return {
      id: consultation.id,
      consultantId: consultation.consultant_id,
      reason: consultation.reason,
      scheduledAt: consultation.scheduled_at,
      status: consultation.status,
      createdAt: consultation.created_at,
      updatedAt: consultation.updated_at,
    };
  }

  async rescheduleConsultation(
    consultationId: string,
    input: RescheduleConsultationRequest,
  ) {
    const student = await this.authService.getCurrentStudent();

    const scheduledDate = new Date(input.scheduledAt);

    if (
      !Number.isFinite(scheduledDate.getTime()) ||
      scheduledDate.getTime() <= Date.now()
    ) {
      throw new ConsultationBookingError(
        "Please select a future date and time.",
        400,
      );
    }

    const consultation = await this.repository.rescheduleConsultation(
      student.id,
      consultationId,
      scheduledDate.toISOString(),
    );

    if (!consultation) {
      throw new ConsultationBookingError(
        "Consultation not found or cannot be rescheduled.",
        404,
      );
    }

    return {
      id: consultation.id,
      consultantId: consultation.consultant_id,
      reason: consultation.reason,
      scheduledAt: consultation.scheduled_at,
      status: consultation.status,
      createdAt: consultation.created_at,
      updatedAt: consultation.updated_at,
    };
  }

  async cancelConsultation(consultationId: string) {
    const student = await this.authService.getCurrentStudent();

    const consultation = await this.repository.cancelConsultation(
      student.id,
      consultationId,
    );

    if (!consultation) {
      throw new ConsultationBookingError(
        "Consultation not found or cannot be cancelled.",
        404,
      );
    }

    return {
      id: consultation.id,
      consultantId: consultation.consultant_id,
      reason: consultation.reason,
      scheduledAt: consultation.scheduled_at,
      status: consultation.status,
      createdAt: consultation.created_at,
      updatedAt: consultation.updated_at,
    };
  }
}
