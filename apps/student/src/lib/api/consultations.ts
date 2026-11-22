import { apiRequest } from "./client";

export type Consultant = {
  id: string;
  firstName: string;
  lastName: string;
};

export type ConsultationStatus = "scheduled" | "completed" | "cancelled";

export type Consultation = {
  id: string;
  consultantId: string;
  reason: string;
  scheduledAt: string;
  status: ConsultationStatus;
  createdAt: string;
  updatedAt: string;
};

export type BookConsultationInput = {
  consultantId: string;
  reason: string;
  scheduledAt: string;
};

export function getConsultants() {
  return apiRequest<{ consultants: Consultant[] }>("/api/student/consultants");
}

export function getConsultations() {
  return apiRequest<{ consultations: Consultation[] }>(
    "/api/student/consultations",
  );
}

export function bookConsultation(input: BookConsultationInput) {
  return apiRequest<{ consultation: Consultation }>(
    "/api/student/consultations",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export function rescheduleConsultation(id: string, scheduledAt: string) {
  return apiRequest<{ consultation: Consultation }>(
    `/api/student/consultations/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ scheduledAt }),
    },
  );
}

export function cancelConsultation(id: string) {
  return apiRequest<{ consultation: Consultation }>(
    `/api/student/consultations/${encodeURIComponent(id)}/cancel`,
    {
      method: "POST",
    },
  );
}
