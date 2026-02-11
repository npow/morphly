import { auth } from "@/auth"

/**
 * Get the Google OAuth access token from the current session.
 * Returns null if not authenticated (demo mode).
 */
export async function getAccessToken(): Promise<string | null> {
  try {
    const session = await auth()
    return session?.accessToken ?? null
  } catch {
    return null
  }
}
