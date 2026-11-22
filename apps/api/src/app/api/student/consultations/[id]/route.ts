
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateRequestOrigin } from "@/lib/security/request-origin";
import { StudentAuthError } from "@/modules/student/auth/auth.service";
import { StudentConsultationsService } from "@/modules/student/consultations/consultations.service";
import { ConsultationBookingError } from "@/modules/student/consultations/consultations.repository";
import {
  consultationIdSchema,
  rescheduleConsultationSchema,
} from "@/modules/student/consultations/consultations.schema";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  const originError = validateRequestOrigin(request);
  if (originError) return originError;

  const { id } = await context.params;

  if (!consultationIdSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid consultation ID" },
      { status: 400 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (!contentType.toLowerCase().startsWith("application/json")) {
    return NextResponse.json(
      { error: "Content-Type must be application/json" },
      { status: 415 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const parsed = rescheduleConsultationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid rescheduling details" },
      { status: 400 }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const service = new StudentConsultationsService(supabase);

    const consultation = await service.rescheduleConsultation(
      id,
      parsed.data
    );

    return NextResponse.json(
      { consultation },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    if (
      error instanceof StudentAuthError ||
      error instanceof ConsultationBookingError
    ) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error("Reschedule endpoint failed", error);

    return NextResponse.json(
      { error: "Unable to reschedule consultation" },
      { status: 500 }
    );
  }
}
