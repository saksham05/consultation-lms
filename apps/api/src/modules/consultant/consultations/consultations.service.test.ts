
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const mocks = vi.hoisted(() => ({
  getCurrentConsultant: vi.fn(),
  listAssigned: vi.fn(),
  findAssignedStudents: vi.fn(),
  completeAssigned: vi.fn(),
}));

vi.mock("../auth/auth.service", () => ({
  ConsultantAuthService: class {
    getCurrentConsultant = mocks.getCurrentConsultant;
  },
}));

vi.mock("./consultations.repository", () => ({
  ConsultantConsultationsRepository: class {
    listAssigned = mocks.listAssigned;
    findAssignedStudents = mocks.findAssignedStudents;
    completeAssigned = mocks.completeAssigned;
  },
}));

import { ConsultantConsultationsService } from "./consultations.service";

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
  return new ConsultantConsultationsService(
    {} as SupabaseClient,
  );
}

describe("ConsultantConsultationsService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getCurrentConsultant.mockResolvedValue({
      id: "consultant-1",
    });
  });

  it("lists only consultations assigned to the consultant", async () => {
    mocks.listAssigned.mockResolvedValue([consultation]);
    mocks.findAssignedStudents.mockResolvedValue([]);

    const result =
      await createService().listAssignedConsultations();

    expect(mocks.listAssigned).toHaveBeenCalledWith(
      "consultant-1",
    );
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("booking-1");
  });

  it("includes student details in assigned consultations", async () => {
    mocks.listAssigned.mockResolvedValue([consultation]);
    mocks.findAssignedStudents.mockResolvedValue([
      {
        id: "student-1",
        first_name: "Alex",
        last_name: "Brown",
        contact_email: "alex@example.com",
      },
    ]);

    const result =
      await createService().listAssignedConsultations();

    expect(result[0].student).toEqual({
      id: "student-1",
      firstName: "Alex",
      lastName: "Brown",
      email: "alex@example.com",
    });
  });

  it("returns null student details when profile is missing", async () => {
    mocks.listAssigned.mockResolvedValue([consultation]);
    mocks.findAssignedStudents.mockResolvedValue([]);

    const result =
      await createService().listAssignedConsultations();

    expect(result[0].student).toBeNull();
  });

  it("deduplicates student IDs before fetching profiles", async () => {
    mocks.listAssigned.mockResolvedValue([
      consultation,
      { ...consultation, id: "booking-2" },
    ]);
    mocks.findAssignedStudents.mockResolvedValue([]);

    await createService().listAssignedConsultations();

    expect(mocks.findAssignedStudents).toHaveBeenCalledWith([
      "student-1",
    ]);
  });

  it("completes a consultation assigned to the consultant", async () => {
    mocks.completeAssigned.mockResolvedValue({
      ...consultation,
      status: "completed",
    });

    const result =
      await createService().completeConsultation("booking-1");

    expect(mocks.completeAssigned).toHaveBeenCalledWith(
      "booking-1",
      "consultant-1",
    );
    expect(result?.status).toBe("completed");
  });

  it("returns null when the booking cannot be completed", async () => {
    mocks.completeAssigned.mockResolvedValue(null);

    const result =
      await createService().completeConsultation("booking-1");

    expect(result).toBeNull();
  });

  it("rejects unauthenticated access", async () => {
    mocks.getCurrentConsultant.mockRejectedValue(
      new Error("Unauthorized"),
    );

    await expect(
      createService().listAssignedConsultations(),
    ).rejects.toThrow("Unauthorized");

    expect(mocks.listAssigned).not.toHaveBeenCalled();
  });
});
