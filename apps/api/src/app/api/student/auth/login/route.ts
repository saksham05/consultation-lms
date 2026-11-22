
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loginSchema } from "@/modules/student/auth/auth.schema";

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON" },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid login request" },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } =
    await supabase.auth.signInWithPassword(parsed.data);

  if (error || !data.user) {
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401 }
    );
  }

  const { data: student, error: profileError } = await supabase
    .from("students")
    .select("id, first_name, last_name, contact_email, is_active")
    .eq("id", data.user.id)
    .single();

  if (profileError || !student?.is_active) {
    await supabase.auth.signOut();

    return NextResponse.json(
      { error: "Student account is unavailable" },
      { status: 403 }
    );
  }

  return NextResponse.json({
    student: {
      id: student.id,
      firstName: student.first_name,
      lastName: student.last_name,
      email: student.contact_email,
    },
  });
}
