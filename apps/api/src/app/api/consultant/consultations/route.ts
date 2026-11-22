import { connection, NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ConsultantAuthError } from "@/modules/consultant/auth/auth.service";
import { ConsultantConsultationsService } from "@/modules/consultant/consultations/consultations.service";

export async function GET() {
  await connection();

  try {
    const supabase = await createSupabaseServerClient();
    const service = new ConsultantConsultationsService(supabase);

    const consultations = await service.listAssignedConsultations();

    return NextResponse.json(
      { consultations },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof ConsultantAuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Consultant consultations endpoint failed", error);

    return NextResponse.json(
      { error: "Unable to retrieve consultations" },
      { status: 500 },
    );
  }
}
