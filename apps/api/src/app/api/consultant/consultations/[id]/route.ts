import { NextRequest, NextResponse } from "next/server";

import { validateRequestOrigin } from "@/lib/security/request-origin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ConsultantAuthError } from "@/modules/consultant/auth/auth.service";
import { ConsultantConsultationsService } from "@/modules/consultant/consultations/consultations.service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(request: NextRequest, context: RouteContext) {
  const originError = validateRequestOrigin(request);

  if (originError) {
    return originError;
  }

  const { id } = await context.params;

  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Invalid consultation ID" },
      { status: 400 },
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const service = new ConsultantConsultationsService(supabase);

    const consultation = await service.completeConsultation(id);

    if (!consultation) {
      return NextResponse.json(
        { error: "Consultation not found or cannot be completed" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { consultation },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof ConsultantAuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Consultant completion endpoint failed", error);

    return NextResponse.json(
      { error: "Unable to complete consultation" },
      { status: 500 },
    );
  }
}
