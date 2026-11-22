import { connection, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { StudentAuthError } from "@/modules/student/auth/auth.service";
import { StudentConsultationsService } from "@/modules/student/consultations/consultations.service";

import { NextRequest } from "next/server";
import { validateRequestOrigin } from "@/lib/security/request-origin";
import { createConsultationSchema } from "@/modules/student/consultations/consultations.schema";
import { ConsultationBookingError } from "@/modules/student/consultations/consultations.repository";

export async function GET() {
  await connection();

  try {
    const supabase = await createSupabaseServerClient();

    const service = new StudentConsultationsService(supabase);

    const consultations = await service.listConsultations();

    return NextResponse.json(
      { consultations },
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

    console.error("Consultations endpoint failed", error);

    return NextResponse.json(
      { error: "Unable to retrieve consultations" },
      { status: 500 },
    );
  }
}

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
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 },
    );
  }

  const parsed = createConsultationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid consultation details",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  try {
    const supabase = await createSupabaseServerClient();

    const service = new StudentConsultationsService(supabase);

    const consultation = await service.bookConsultation(parsed.data);

    return NextResponse.json(
      { consultation },
      {
        status: 201,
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

    if (error instanceof ConsultationBookingError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Consultation booking failed", error);

    return NextResponse.json(
      { error: "Unable to book consultation" },
      { status: 500 },
    );
  }
}
