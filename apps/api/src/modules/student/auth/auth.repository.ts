
import type { SupabaseClient } from "@supabase/supabase-js";

export type StudentProfile = {
  id: string;
  first_name: string;
  last_name: string;
  contact_email: string;
  is_active: boolean;
};

export type CreateStudentProfile = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
};

export class StudentAuthRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findStudentById(
    id: string
  ): Promise<StudentProfile | null> {
    const { data, error } = await this.supabase
      .from("students")
      .select(
        "id, first_name, last_name, contact_email, is_active"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error("Failed to retrieve student profile");
    }

    return data;
  }

  async createStudentProfile(
    input: CreateStudentProfile
  ): Promise<void> {
    const { error } = await this.supabase
      .from("students")
      .insert({
        id: input.id,
        first_name: input.firstName,
        last_name: input.lastName,
        contact_email: input.email,
      });

    // A concurrent request may already have created the profile.
    if (error && error.code !== "23505") {
      throw new Error("Failed to create student profile");
    }
  }
}
