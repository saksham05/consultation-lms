import type { SupabaseClient } from "@supabase/supabase-js";

import {
  ConsultantAuthRepository,
  type ConsultantProfile,
} from "./auth.repository";

import type { ConsultantLoginRequest } from "./auth.schema";

export class ConsultantAuthError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ConsultantAuthError";
  }
}

export class ConsultantAuthService {
  private readonly repository: ConsultantAuthRepository;

  constructor(private readonly supabase: SupabaseClient) {
    this.repository = new ConsultantAuthRepository(supabase);
  }

  private async getConsultantProfile(userId: string) {
    const consultant = await this.repository.findConsultantById(userId);

    if (!consultant || !consultant.is_active) {
      throw new ConsultantAuthError("Consultant account unavailable", 403);
    }

    return this.mapConsultant(consultant);
  }

  private mapConsultant(consultant: ConsultantProfile) {
    return {
      id: consultant.id,
      firstName: consultant.first_name,
      lastName: consultant.last_name,
      email: consultant.contact_email,
      role: consultant.role,
    };
  }

  async login(input: ConsultantLoginRequest) {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

    if (error || !data.user) {
      throw new ConsultantAuthError("Invalid email or password", 401);
    }

    try {
      return await this.getConsultantProfile(data.user.id);
    } catch (error) {
      await this.supabase.auth.signOut();
      throw error;
    }
  }

  async getCurrentConsultant() {
    const { data, error } = await this.supabase.auth.getUser();

    if (error || !data.user) {
      throw new ConsultantAuthError("Unauthorized", 401);
    }

    return this.getConsultantProfile(data.user.id);
  }

  async logout() {
    const { error } = await this.supabase.auth.signOut();

    if (error) {
      throw new Error("Failed to sign out");
    }
  }
}
