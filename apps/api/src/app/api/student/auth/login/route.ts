import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loginSchema } from "@/modules/student/auth/auth.schema";
import {
  StudentAuthError,
  StudentAuthService,
} from "@/modules/student/auth/auth.service";
import { validateRequestOrigin } from "@/lib/security/request-origin";

export async function POST(request: NextRequest) {
  const originError = validateRequestOrigin(request);

  if (originError) {
    return originError;
  }
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid login request" },
      { status: 400 },
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const service = new StudentAuthService(supabase);

    const student = await service.login(parsed.data);

    return NextResponse.json({ student });
  } catch (error) {
    if (error instanceof StudentAuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Student login failed:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
