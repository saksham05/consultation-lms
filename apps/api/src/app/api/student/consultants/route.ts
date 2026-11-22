import { connection, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { StudentAuthError } from "@/modules/student/auth/auth.service";
import { StudentConsultationsService } from "@/modules/student/consultations/consultations.service";

export async function GET() {
  await connection();

  try {
    const supabase = await createSupabaseServerClient();

    const service = new StudentConsultationsService(supabase);

    const consultants = await service.listConsultants();

    return NextResponse.json(
      { consultants },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    if (error instanceof StudentAuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Consultants endpoint failed", error);

    return NextResponse.json(
      { error: "Unable to retrieve consultants" },
      { status: 500 },
    );
  }
}
