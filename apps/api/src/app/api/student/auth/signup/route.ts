import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signupSchema } from "@/modules/student/auth/auth.schema";
import { validateRequestOrigin } from "@/lib/security/request-origin";
import {
  StudentAuthError,
  StudentAuthService,
} from "@/modules/student/auth/auth.service";

export async function POST(request: NextRequest) {
  const originError = validateRequestOrigin(request);

  if (originError) {
    return originError;
  }
  const contentType = request.headers.get("content-type") ?? "";

  if (!contentType.toLowerCase().startsWith("application/json")) {
    return NextResponse.json(
      { error: "Content-Type must be application/json" },
      { status: 415 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid signup details" },
      { status: 400 },
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const service = new StudentAuthService(supabase);

    const result = await service.signup(parsed.data);

    return NextResponse.json(result, {
      status: result.requiresEmailConfirmation ? 202 : 201,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof StudentAuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Student signup failed:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
