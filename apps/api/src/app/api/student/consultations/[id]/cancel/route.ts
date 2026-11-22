
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateRequestOrigin } from "@/lib/security/request-origin";
import { StudentAuthError } from "@/modules/student/auth/auth.service";
import { StudentConsultationsService } from "@/modules/student/consultations/consultations.service";
import { ConsultationBookingError } from "@/modules/student/consultations/consultations.repository";
import { consultationIdSchema } from "@/modules/student/consultations/consultations.schema";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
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

  try {
    const supabase = await createSupabaseServerClient();
    const service = new StudentConsultationsService(supabase);

    const consultation = await service.cancelConsultation(id);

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

    console.error("Cancel endpoint failed", error);

    return NextResponse.json(
      { error: "Unable to cancel consultation" },
      { status: 500 }
    );
  }
}
