"use server";

import { redirect } from "next/navigation";
import { setSessionCookie, clearSessionCookie } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";

export type LoginResult = { success: false; error: string } | { success: true };

/** Only paths inside the two signed-in areas are followed, never another site. */
function safeReturnPath(value: FormDataEntryValue | null): string {
  const path = typeof value === "string" ? value : "";
  return /^\/(admin|flight-reservation)(\/[A-Za-z0-9-]+)*$/.test(path) ? path : "/admin";
}

export async function login(_prevState: LoginResult | null, formData: FormData): Promise<LoginResult> {
  const parsed = loginSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) {
    return { success: false, error: "Password is required" };
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    console.error("ADMIN_PASSWORD is not configured.");
    return { success: false, error: "Admin login is not configured." };
  }

  if (parsed.data.password !== adminPassword) {
    return { success: false, error: "Incorrect password" };
  }

  await setSessionCookie();
  redirect(safeReturnPath(formData.get("next")));
}

export async function logout(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin/login");
}
