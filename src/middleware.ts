export { auth as middleware } from "@/auth"

export const config = {
  // Only run middleware on API auth routes for session refresh.
  // Do NOT block unauthenticated users — preserves demo mode.
  matcher: ["/api/auth/:path*"],
}
