import { connection, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ConsultantAuthError,
  ConsultantAuthService,
} from "@/modules/consultant/auth/auth.service";

export async function GET() {
  await connection();

  try {
    const supabase = await createSupabaseServerClient();
    const service = new ConsultantAuthService(supabase);

    const consultant = await service.getCurrentConsultant();

    return NextResponse.json(
      { consultant },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof ConsultantAuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Consultant session lookup failed", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
