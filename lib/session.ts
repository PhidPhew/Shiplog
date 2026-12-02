import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type Workspace = { id: string; name: string; slug: string };

/** The signed-in user and a Supabase client acting as them. Redirects to /login otherwise. */
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

type Supabase = Awaited<ReturnType<typeof requireUser>>["supabase"];

/** The user's workspace. RLS only returns workspaces they belong to. One per user for now. */
export async function getWorkspace(supabase: Supabase): Promise<Workspace | null> {
  const { data, error } = await supabase
    .from("workspaces")
    .select("id, name, slug")
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}
