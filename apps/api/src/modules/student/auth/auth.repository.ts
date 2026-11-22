import type { SupabaseClient } from "@supabase/supabase-js";

export type StudentProfile = {
  id: string;
  first_name: string;
  last_name: string;
  contact_email: string;
  is_active: boolean;
};

export class StudentAuthRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findStudentById(id: string): Promise<StudentProfile | null> {
    const { data, error } = await this.supabase
      .from("students")
      .select("id, first_name, last_name, contact_email, is_active")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error("Failed to retrieve student profile");
    }

    return data;
  }

  async registerStudentProfile(
    firstName: string,
    lastName: string,
  ): Promise<void> {
    const { error } = await this.supabase.rpc("register_my_student_profile", {
      p_first_name: firstName,
      p_last_name: lastName,
    });

    if (error) {
      console.error("Student registration failed", {
        code: error.code,
      });

      throw new Error("Failed to register student profile");
    }
  }
}
