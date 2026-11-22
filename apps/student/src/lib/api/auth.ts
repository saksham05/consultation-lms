import { apiRequest } from "./client";

export type Student = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type SignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

export type SignupResponse = {
  requiresEmailConfirmation: boolean;
  student: Student | null;
};

export function login(input: LoginInput) {
  return apiRequest<{ student: Student }>("/api/student/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function signup(input: SignupInput) {
  return apiRequest<SignupResponse>("/api/student/auth/signup", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getCurrentStudent() {
  return apiRequest<{ student: Student }>("/api/student/auth/me");
}

export function logout() {
  return apiRequest<{ message: string }>("/api/student/auth/logout", {
    method: "POST",
  });
}
