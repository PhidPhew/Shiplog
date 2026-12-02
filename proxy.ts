import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Only the signed-in parts of the app. The landing page and public changelogs
  // never touch the session, so they stay fast and cacheable.
  matcher: ["/app/:path*", "/login"],
};
