import { NextRequest, NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateRequestOrigin } from "@/lib/security/request-origin";

import { ConsultantAuthService } from "@/modules/consultant/auth/auth.service";

export async function POST(request: NextRequest) {
  const originError = validateRequestOrigin(request);

  if (originError) {
    return originError;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const service = new ConsultantAuthService(supabase);

    await service.logout();

    return NextResponse.json(
      { message: "Logged out successfully" },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Consultant logout failed", error);

    return NextResponse.json({ error: "Failed to log out" }, { status: 500 });
  }
}
