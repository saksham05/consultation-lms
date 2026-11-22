import { apiRequest } from "./client";

export type Consultant = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "owner" | "admin" | "manager";
};

export type LoginInput = {
  email: string;
  password: string;
};

export function login(input: LoginInput) {
  return apiRequest<{ consultant: Consultant }>("/api/consultant/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getCurrentConsultant() {
  return apiRequest<{ consultant: Consultant }>("/api/consultant/auth/me");
}

export function logout() {
  return apiRequest<{ message: string }>("/api/consultant/auth/logout", {
    method: "POST",
  });
}
