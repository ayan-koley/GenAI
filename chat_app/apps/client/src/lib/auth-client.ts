import { createAuthClient } from "better-auth/react";

/**
 * Better Auth React client configured for GitHub social sign-in.
 * Uses relative /api/auth via Vite proxy in development, or VITE_API_URL in production.
 */
export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_URL || undefined,
});
