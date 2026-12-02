import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

function env() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.local.",
    );
  }
  return { url, key };
}

/**
 * Supabase client for the signed-in user. Every query runs as that user,
 * so Row Level Security decides what they can see and change.
 */
export async function createClient() {
  // Read cookies first: it marks the page as per-request, so builds don't need the env vars.
  const cookieStore = await cookies();
  const { url, key } = env();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // proxy.ts refreshes the session cookie on every request instead.
        }
      },
    },
  });
}

/** Cookie-free client for public pages. It has the anonymous role only. */
export function createPublicClient() {
  const { url, key } = env();
  return createPlainClient(url, key, { auth: { persistSession: false } });
}
