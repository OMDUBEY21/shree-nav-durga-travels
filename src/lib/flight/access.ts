import { isAuthenticated } from "@/lib/auth";

/**
 * Whether the flight section asks for the admin password. Off for now, at the office's request.
 * Set to true to require it again.
 */
export const FLIGHT_LOGIN_REQUIRED: boolean = false;

export async function canUseFlight(): Promise<boolean> {
  return !FLIGHT_LOGIN_REQUIRED || (await isAuthenticated());
}
