
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { StudentAuthService } from "@/modules/student/auth/auth.service";

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    const service = new StudentAuthService(supabase);

    await service.logout();

    return NextResponse.json(
      { message: "Logged out successfully" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Student logout failed:", error);

    return NextResponse.json(
      { error: "Failed to log out" },
      { status: 500 }
    );
  }
}
