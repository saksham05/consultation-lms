import type { SupabaseClient } from "@supabase/supabase-js";

export type ConsultantProfile = {
  id: string;
  first_name: string;
  last_name: string;
  contact_email: string;
  role: "owner" | "admin" | "manager";
  is_active: boolean;
};

export class ConsultantAuthRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findConsultantById(id: string): Promise<ConsultantProfile | null> {
    const { data, error } = await this.supabase.rpc(
      "get_my_consultant_profile",
    );

    if (error) {
      console.error("Consultant profile lookup failed", {
        code: error.code,
      });

      throw new Error("Failed to retrieve consultant profile");
    }

    const consultant = data?.[0] as ConsultantProfile | undefined;

    // Defensive verification: the RPC must only return
    // the authenticated consultant's own profile.
    if (!consultant || consultant.id !== id) {
      return null;
    }

    return consultant;
  }
}
