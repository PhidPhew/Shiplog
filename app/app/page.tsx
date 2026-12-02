import Link from "next/link";
import { Suspense } from "react";
import { getWorkspace, requireUser } from "@/lib/session";
import { removeRepo } from "./actions";
import { AddRepoForm, CreateWorkspaceForm, GenerateButton } from "./forms";

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

async function Dashboard() {
  const { supabase } = await requireUser();
  const workspace = await getWorkspace(supabase);

  if (!workspace) {
    return (
      <section>
        <h1 className="text-3xl font-bold tracking-tight">Set up your changelog</h1>
        <p className="mt-2 max-w-prose text-fog">
          Name your team and pick the address for your public changelog. You can connect repos next.
        </p>
        <CreateWorkspaceForm />
      </section>
    );
  }

  const [{ data: repos }, { data: releases }] = await Promise.all([
    supabase.from("repos").select("id, full_name").eq("workspace_id", workspace.id).order("created_at"),
    supabase
      .from("releases")
      .select("id, title, version, status, published_at, created_at, repos(full_name)")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false })
      .limit(50)
      .overrideTypes<{ repos: { full_name: string } | null }[], { merge: true }>(),
  ]);

  return (
    <div className="grid gap-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{workspace.name}</h1>
          <p className="mt-1 text-sm text-fog">Draft release notes from merged PRs, then publish.</p>
        </div>
        <Link
          href={`/c/${workspace.slug}`}
          target="_blank"
          className="text-sm text-marigold underline decoration-marigold/40 underline-offset-4 hover:decoration-marigold"
        >
          Public changelog: /c/{workspace.slug} ↗
        </Link>
      </div>

      <section aria-labelledby="repos">
        <h2 id="repos" className="text-lg font-semibold">
          Repos
        </h2>
        <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-panel">
          {repos?.map((repo) => (
            <li key={repo.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate font-mono text-sm">{repo.full_name}</p>
                <form action={removeRepo.bind(null, repo.id)}>
                  <button className="mt-1 text-xs text-fog hover:text-red-300">Disconnect</button>
                </form>
              </div>
              <GenerateButton repoId={repo.id} />
            </li>
          ))}
          <li className="p-5">
            {!repos?.length && <p className="mb-3 text-sm text-fog">Connect a public GitHub repo to start.</p>}
            <AddRepoForm />
          </li>
        </ul>
      </section>

      <section aria-labelledby="releases">
        <h2 id="releases" className="text-lg font-semibold">
          Releases
        </h2>
        {releases?.length ? (
          <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-panel">
            {releases.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/app/releases/${r.id}`}
                  className="flex items-center justify-between gap-4 p-5 transition-colors hover:bg-ink/40"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {r.version && <span className="mr-2 font-mono text-sm text-marigold">{r.version}</span>}
                      {r.title}
                    </p>
                    <p className="mt-1 text-xs text-fog">
                      {r.repos?.full_name ?? "No repo"} ·{" "}
                      {dateFormat.format(new Date(r.published_at ?? r.created_at))}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                      r.status === "published" ? "bg-marigold/15 text-marigold" : "bg-line text-fog"
                    }`}
                  >
                    {r.status === "published" ? "Published" : "Draft"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed border-line p-8 text-center text-sm text-fog">
            No releases yet. Draft one from a repo above.
          </p>
        )}
      </section>
    </div>
  );
}

function Loading() {
  return (
    <div aria-busy className="grid gap-4">
      <div className="h-9 w-48 animate-pulse rounded-lg bg-panel" />
      <div className="h-40 animate-pulse rounded-2xl bg-panel" />
    </div>
  );
}

export default function AppPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Dashboard />
    </Suspense>
  );
}
