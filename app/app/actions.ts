"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { GitHubError, getMergedPullRequests, getPublicRepo, parseRepoInput } from "@/lib/github";
import { ReleaseNotesError, writeReleaseNotes } from "@/lib/release-notes";
import { changelogTag } from "@/lib/changelog-tag";
import { getWorkspace, requireUser } from "@/lib/session";

export type FormState = { error?: string; saved?: boolean };

const DAILY_LIMIT = Number(process.env.DAILY_GENERATION_LIMIT || 10);


// ---------------------------------------------------------------------------
// Workspace
// ---------------------------------------------------------------------------

const WorkspaceInput = z.object({
  name: z.string().trim().min(1, "Give your team a name.").max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$/, "Use 1–40 lowercase letters, numbers or dashes."),
});

export async function createWorkspace(_: FormState, form: FormData): Promise<FormState> {
  const parsed = WorkspaceInput.safeParse({ name: form.get("name"), slug: form.get("slug") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("create_workspace", {
    ws_name: parsed.data.name,
    ws_slug: parsed.data.slug,
  });
  if (error?.code === "23505") return { error: "That changelog URL is taken. Try another." };
  if (error) return { error: "Couldn't create the workspace. Try again." };

  revalidatePath("/app");
  return {};
}

// ---------------------------------------------------------------------------
// Repos
// ---------------------------------------------------------------------------

export async function addRepo(_: FormState, form: FormData): Promise<FormState> {
  const input = parseRepoInput(String(form.get("repo") ?? ""));
  if (!input) return { error: 'Paste a GitHub URL or "owner/name".' };

  const { supabase } = await requireUser();
  const workspace = await getWorkspace(supabase);
  if (!workspace) return { error: "Create a workspace first." };

  let fullName: string;
  try {
    fullName = await getPublicRepo(input);
  } catch (e) {
    if (e instanceof GitHubError) return { error: e.message };
    throw e;
  }

  const { error } = await supabase.from("repos").insert({ workspace_id: workspace.id, full_name: fullName });
  if (error?.code === "23505") return { error: "That repo is already connected." };
  if (error) return { error: "Couldn't connect the repo. Try again." };

  revalidatePath("/app");
  return {};
}

export async function removeRepo(repoId: string) {
  const { supabase } = await requireUser();
  await supabase.from("repos").delete().eq("id", repoId);
  revalidatePath("/app");
}

// ---------------------------------------------------------------------------
// AI draft
// ---------------------------------------------------------------------------

export async function generateDraft(repoId: string): Promise<FormState> {
  const { supabase, user } = await requireUser();

  // RLS returns the repo only if the user belongs to its workspace.
  const { data: repo } = await supabase
    .from("repos")
    .select("id, workspace_id, full_name, created_at")
    .eq("id", repoId)
    .maybeSingle();
  if (!repo) return { error: "Repo not found." };

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("generation_log")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", dayAgo);
  if ((count ?? 0) >= DAILY_LIMIT) {
    return { error: `You've used today's ${DAILY_LIMIT} AI drafts. More tomorrow.` };
  }

  // Start after the last release for this repo, or 30 days back for the first one.
  const { data: last } = await supabase
    .from("releases")
    .select("created_at")
    .eq("repo_id", repo.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const since = last ? new Date(last.created_at) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  let pulls;
  try {
    pulls = await getMergedPullRequests(repo.full_name, since);
  } catch (e) {
    if (e instanceof GitHubError) return { error: e.message };
    throw e;
  }
  if (pulls.length === 0) {
    return { error: `No pull requests merged since ${since.toDateString()}.` };
  }

  // Log before calling the AI, so failed or abandoned calls still count toward the limit.
  const { error: logError } = await supabase.from("generation_log").insert({});
  if (logError) return { error: "Couldn't start the draft. Try again." };

  let draft;
  try {
    draft = await writeReleaseNotes(repo.full_name, pulls);
  } catch (e) {
    if (e instanceof ReleaseNotesError) return { error: e.message };
    throw e;
  }

  const { data: release, error } = await supabase
    .from("releases")
    .insert({
      workspace_id: repo.workspace_id,
      repo_id: repo.id,
      title: draft.title,
      body: draft.body,
      source_prs: pulls.map((p) => ({ number: p.number, title: p.title, url: p.url, merged_at: p.mergedAt })),
    })
    .select("id")
    .single();
  if (error) return { error: "Couldn't save the draft. Try again." };

  redirect(`/app/releases/${release.id}`);
}

// ---------------------------------------------------------------------------
// Releases
// ---------------------------------------------------------------------------

const ReleaseInput = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1, "Add a title.").max(140, "Keep the title under 140 characters."),
  version: z.string().trim().max(40, "Keep the version under 40 characters."),
  body: z.string().max(20000, "The notes are too long."),
});

async function slugFor(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], releaseId: string) {
  const { data } = await supabase
    .from("releases")
    .select("workspaces(slug)")
    .eq("id", releaseId)
    .maybeSingle<{ workspaces: { slug: string } | null }>();
  return data?.workspaces?.slug ?? null;
}

export async function saveRelease(_: FormState, form: FormData): Promise<FormState> {
  const parsed = ReleaseInput.safeParse({
    id: form.get("id"),
    title: form.get("title"),
    version: form.get("version") ?? "",
    body: form.get("body") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, title, version, body } = parsed.data;

  const { supabase } = await requireUser();
  const publish = form.get("intent") === "publish";
  const unpublish = form.get("intent") === "unpublish";

  const { data, error } = await supabase
    .from("releases")
    .update({
      title,
      version: version || null,
      body,
      ...(publish ? { status: "published", published_at: new Date().toISOString() } : {}),
      ...(unpublish ? { status: "draft", published_at: null } : {}),
    })
    .eq("id", id)
    .select("id, status");
  if (error || !data?.length) return { error: "Couldn't save. Try again." };

  // Published releases (and edits to them) show up on the public page right away.
  const slug = await slugFor(supabase, id);
  if (slug) updateTag(changelogTag(slug));
  revalidatePath(`/app/releases/${id}`);
  revalidatePath("/app");
  return { saved: true };
}

export async function deleteRelease(id: string) {
  const { supabase } = await requireUser();
  const slug = await slugFor(supabase, id);
  await supabase.from("releases").delete().eq("id", id);
  if (slug) updateTag(changelogTag(slug));
  redirect("/app");
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function signOut() {
  const { supabase } = await requireUser();
  await supabase.auth.signOut();
  redirect("/");
}
