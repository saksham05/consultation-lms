
import type { SupabaseClient } from "@supabase/supabase-js";
import { StudentAuthRepository } from "./auth.repository";
import type { LoginRequest } from "./auth.schema";

export class StudentAuthError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "StudentAuthError";
  }
}

export class StudentAuthService {
  private readonly repository: StudentAuthRepository;

  constructor(private readonly supabase: SupabaseClient) {
    this.repository = new StudentAuthRepository(supabase);
  }

  private async getStudentProfile(userId: string) {
    const student = await this.repository.findStudentById(userId);

    if (!student || !student.is_active) {
      throw new StudentAuthError(
        "Student account unavailable",
        403
      );
    }

    return {
      id: student.id,
      firstName: student.first_name,
      lastName: student.last_name,
      email: student.contact_email,
    };
  }

  async login(input: LoginRequest) {
    const { data, error } =
      await this.supabase.auth.signInWithPassword(input);

    if (error || !data.user) {
      throw new StudentAuthError(
        "Invalid email or password",
        401
      );
    }

    try {
      return await this.getStudentProfile(data.user.id);
    } catch (error) {
      await this.supabase.auth.signOut();

      throw error;
    }
  }

  async getCurrentStudent() {
    const { data, error } = await this.supabase.auth.getUser();

    if (error || !data.user) {
      throw new StudentAuthError("Unauthorized", 401);
    }

    return this.getStudentProfile(data.user.id);
  }

  async logout() {
    const { error } = await this.supabase.auth.signOut();

    if (error) {
      throw new Error("Failed to sign out");
    }
  }
}
