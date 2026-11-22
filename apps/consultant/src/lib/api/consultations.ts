import { apiRequest } from "./client";

export type ConsultationStatus = "scheduled" | "completed" | "cancelled";

export type AssignedConsultation = {
  id: string;
  studentId: string;
  reason: string;
  scheduledAt: string;
  status: ConsultationStatus;
  createdAt: string;
  updatedAt: string;

  student: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
};

export function getAssignedConsultations() {
  return apiRequest<{
    consultations: AssignedConsultation[];
  }>("/api/consultant/consultations");
}

export function completeConsultation(id: string) {
  return apiRequest<{
    consultation: AssignedConsultation;
  }>(`/api/consultant/consultations/${encodeURIComponent(id)}`, {
    method: "PATCH",
  });
}
