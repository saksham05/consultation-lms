
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const mocks = vi.hoisted(() => ({
  getCurrentStudent: vi.fn(),
  listConsultants: vi.fn(),
  listStudentConsultations: vi.fn(),
  findActiveConsultant: vi.fn(),
  createConsultation: vi.fn(),
  rescheduleConsultation: vi.fn(),
  cancelConsultation: vi.fn(),
}));

vi.mock("../auth/auth.service", () => ({
  StudentAuthService: class {
    getCurrentStudent = mocks.getCurrentStudent;
  },
}));

vi.mock("./consultations.repository", () => ({
  ConsultationBookingError: class extends Error {
    constructor(
      message: string,
      public status: number,
    ) {
      super(message);
      this.name = "ConsultationBookingError";
    }
  },
  StudentConsultationsRepository: class {
    listConsultants = mocks.listConsultants;
    listStudentConsultations = mocks.listStudentConsultations;
    findActiveConsultant = mocks.findActiveConsultant;
    createConsultation = mocks.createConsultation;
    rescheduleConsultation = mocks.rescheduleConsultation;
    cancelConsultation = mocks.cancelConsultation;
  },
}));

import { StudentConsultationsService } from "./consultations.service";

const student = { id: "student-1" };

const consultation = {
  id: "booking-1",
  student_id: "student-1",
  consultant_id: "consultant-1",
  reason: "Math revision",
  scheduled_at: "2030-01-10T10:00:00.000Z",
  status: "scheduled",
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

function createService() {
  return new StudentConsultationsService(
    {} as SupabaseClient,
  );
}

describe("StudentConsultationsService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getCurrentStudent.mockResolvedValue(student);
  });

  it("lists active consultants and maps their names", async () => {
    mocks.listConsultants.mockResolvedValue([
      {
        id: "consultant-1",
        first_name: "Jane",
        last_name: "Smith",
      },
    ]);

    const result = await createService().listConsultants();

    expect(result).toEqual([
      {
        id: "consultant-1",
        firstName: "Jane",
        lastName: "Smith",
      },
    ]);
  });

  it("authenticates before listing consultants", async () => {
    mocks.getCurrentStudent.mockRejectedValue(
      new Error("Unauthorized"),
    );

    await expect(
      createService().listConsultants(),
    ).rejects.toThrow("Unauthorized");

    expect(mocks.listConsultants).not.toHaveBeenCalled();
  });

  it("lists only consultations requested for the authenticated student", async () => {
    mocks.listStudentConsultations.mockResolvedValue([
      consultation,
    ]);

    const result = await createService().listConsultations();

    expect(mocks.listStudentConsultations).toHaveBeenCalledWith(
      "student-1",
    );
    expect(result[0]).toMatchObject({
      id: "booking-1",
      consultantId: "consultant-1",
      reason: "Math revision",
      status: "scheduled",
    });
  });

  it("books a valid future consultation", async () => {
    mocks.findActiveConsultant.mockResolvedValue({
      id: "consultant-1",
    });
    mocks.createConsultation.mockResolvedValue(consultation);

    const result = await createService().bookConsultation({
      consultantId: "consultant-1",
      reason: "Math revision",
      scheduledAt: "2030-01-10T10:00:00.000Z",
    });

    expect(mocks.createConsultation).toHaveBeenCalledWith({
      studentId: "student-1",
      consultantId: "consultant-1",
      reason: "Math revision",
      scheduledAt: "2030-01-10T10:00:00.000Z",
    });
    expect(result.status).toBe("scheduled");
  });

  it("rejects invalid booking dates", async () => {
    await expect(
      createService().bookConsultation({
        consultantId: "consultant-1",
        reason: "Math revision",
        scheduledAt: "invalid-date",
      }),
    ).rejects.toThrow("Please select a future date and time.");

    expect(mocks.createConsultation).not.toHaveBeenCalled();
  });

  it("rejects past booking dates", async () => {
    await expect(
      createService().bookConsultation({
        consultantId: "consultant-1",
        reason: "Math revision",
        scheduledAt: "2020-01-01T10:00:00.000Z",
      }),
    ).rejects.toThrow("Please select a future date and time.");
  });

  it("rejects unavailable consultants", async () => {
    mocks.findActiveConsultant.mockResolvedValue(null);

    await expect(
      createService().bookConsultation({
        consultantId: "consultant-1",
        reason: "Math revision",
        scheduledAt: "2030-01-10T10:00:00.000Z",
      }),
    ).rejects.toThrow("Selected consultant is unavailable.");

    expect(mocks.createConsultation).not.toHaveBeenCalled();
  });

  it("reschedules a consultation owned by the student", async () => {
    mocks.rescheduleConsultation.mockResolvedValue(consultation);

    const result = await createService().rescheduleConsultation(
      "booking-1",
      { scheduledAt: "2030-01-10T10:00:00.000Z" },
    );

    expect(mocks.rescheduleConsultation).toHaveBeenCalledWith(
      "student-1",
      "booking-1",
      "2030-01-10T10:00:00.000Z",
    );
    expect(result.id).toBe("booking-1");
  });

  it("rejects past reschedule dates", async () => {
    await expect(
      createService().rescheduleConsultation(
        "booking-1",
        { scheduledAt: "2020-01-01T00:00:00.000Z" },
      ),
    ).rejects.toThrow("Please select a future date and time.");

    expect(mocks.rescheduleConsultation).not.toHaveBeenCalled();
  });

  it("rejects rescheduling an unavailable booking", async () => {
    mocks.rescheduleConsultation.mockResolvedValue(null);

    await expect(
      createService().rescheduleConsultation(
        "booking-1",
        { scheduledAt: "2030-01-10T10:00:00.000Z" },
      ),
    ).rejects.toThrow(
      "Consultation not found or cannot be rescheduled.",
    );
  });

  it("cancels a consultation owned by the student", async () => {
    mocks.cancelConsultation.mockResolvedValue({
      ...consultation,
      status: "cancelled",
    });

    const result = await createService().cancelConsultation(
      "booking-1",
    );

    expect(mocks.cancelConsultation).toHaveBeenCalledWith(
      "student-1",
      "booking-1",
    );
    expect(result.status).toBe("cancelled");
  });

  it("rejects cancelling an unavailable booking", async () => {
    mocks.cancelConsultation.mockResolvedValue(null);

    await expect(
      createService().cancelConsultation("booking-1"),
    ).rejects.toThrow(
      "Consultation not found or cannot be cancelled.",
    );
  });
});
