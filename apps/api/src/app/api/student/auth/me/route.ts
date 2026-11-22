import { connection, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  StudentAuthError,
  StudentAuthService,
} from "@/modules/student/auth/auth.service";

export async function GET() {
  await connection();

  try {
    const supabase = await createSupabaseServerClient();
    const service = new StudentAuthService(supabase);

    const student = await service.getCurrentStudent();

    return NextResponse.json(
      { student },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof StudentAuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Student session lookup failed:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
