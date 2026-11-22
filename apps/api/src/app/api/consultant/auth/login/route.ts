import { NextRequest, NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateRequestOrigin } from "@/lib/security/request-origin";

import { consultantLoginSchema } from "@/modules/consultant/auth/auth.schema";

import {
  ConsultantAuthError,
  ConsultantAuthService,
} from "@/modules/consultant/auth/auth.service";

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

  const parsed = consultantLoginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid login request" },
      { status: 400 },
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const service = new ConsultantAuthService(supabase);

    const consultant = await service.login(parsed.data);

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

    console.error("Consultant login failed", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
