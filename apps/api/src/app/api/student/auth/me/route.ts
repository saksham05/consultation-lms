
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();

  // getUser validates the identity with Supabase Auth.
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError || !authData.user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { data: student, error } = await supabase
    .from("students")
    .select("id, first_name, last_name, contact_email, is_active")
    .eq("id", authData.user.id)
    .single();

  if (error || !student?.is_active) {
    return NextResponse.json(
      { error: "Student account unavailable" },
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
