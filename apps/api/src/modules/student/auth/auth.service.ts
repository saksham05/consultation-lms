
import type {
  SupabaseClient,
  User,
} from "@supabase/supabase-js";

import {
  StudentAuthRepository,
} from "./auth.repository";

import type {
  LoginRequest,
  SignupRequest,
} from "./auth.schema";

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

  private async ensureStudentProfile(user: User) {
    const existing = await this.repository.findStudentById(
      user.id
    );

    if (existing) {
      return this.getStudentProfile(user.id);
    }

    // Only users explicitly registered through student signup
    // may automatically create a student profile.
    if (user.user_metadata?.account_type !== "student") {
      throw new StudentAuthError(
        "Student account unavailable",
        403
      );
    }

    if (!user.email || !user.email_confirmed_at) {
      throw new StudentAuthError(
        "Email confirmation required",
        403
      );
    }

    const firstName = user.user_metadata?.first_name;
    const lastName = user.user_metadata?.last_name;

    if (
      typeof firstName !== "string" ||
      typeof lastName !== "string" ||
      !firstName.trim() ||
      !lastName.trim() ||
      firstName.length > 100 ||
      lastName.length > 100
    ) {
      throw new StudentAuthError(
        "Student registration details unavailable",
        403
      );
    }

    await this.repository.createStudentProfile({
      id: user.id,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: user.email,
    });

    return this.getStudentProfile(user.id);
  }

  async signup(input: SignupRequest) {
    const { data, error } = await this.supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          account_type: "student",
          first_name: input.firstName,
          last_name: input.lastName,
        },
      },
    });

    if (error) {
      if (error.status === 429) {
        throw new StudentAuthError(
          "Too many requests. Please try again later.",
          429
        );
      }

      throw new StudentAuthError(
        "Unable to complete registration",
        400
      );
    }

    if (!data.user) {
      throw new StudentAuthError(
        "Unable to complete registration",
        400
      );
    }

    if (!data.session) {
      return {
        requiresEmailConfirmation: true,
        student: null,
      };
    }

    const student = await this.ensureStudentProfile(data.user);

    return {
      requiresEmailConfirmation: false,
      student,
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
      return await this.ensureStudentProfile(data.user);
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

    return this.ensureStudentProfile(data.user);
  }

  async logout() {
    const { error } = await this.supabase.auth.signOut();

    if (error) {
      throw new Error("Failed to sign out");
    }
  }
}
