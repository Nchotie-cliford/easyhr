import Cookies from "js-cookie";
import { authApi } from "./api";
import type { AuthToken, User } from "@/types";

const TOKEN_KEY = "easyhr_token";
const USER_KEY = "easyhr_user";

export async function login(email: string, password: string): Promise<AuthToken> {
  const data: AuthToken = await authApi.login(email, password);
  Cookies.set(TOKEN_KEY, data.access_token, { expires: 1 });
  sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data;
}

export function logout(): void {
  Cookies.remove(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  window.location.href = "/login";
}

export function getToken(): string | undefined {
  return Cookies.get(TOKEN_KEY);
}

export function getCurrentUser(): User | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function isAuthenticated(): boolean {
  return !!getToken();
}
