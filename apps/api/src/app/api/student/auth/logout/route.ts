import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { StudentAuthService } from "@/modules/student/auth/auth.service";
import { NextRequest } from "next/server";
import { validateRequestOrigin } from "@/lib/security/request-origin";

export async function POST(request: NextRequest) {
  const originError = validateRequestOrigin(request);

  if (originError) {
    return originError;
  }
  try {
    const supabase = await createSupabaseServerClient();
    const service = new StudentAuthService(supabase);

    await service.logout();

    return NextResponse.json(
      { message: "Logged out successfully" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Student logout failed:", error);

    return NextResponse.json({ error: "Failed to log out" }, { status: 500 });
  }
}
