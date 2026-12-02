import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { ReleaseEditor } from "../../forms";

type SourcePr = { number: number; title: string; url: string };

async function Editor({ params }: { params: PageProps<"/app/releases/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { supabase } = await requireUser();
  // RLS returns nothing if this release belongs to another team, so they get a 404.
  const { data: release } = await supabase
    .from("releases")
    .select("id, title, version, body, status, source_prs, workspaces(slug), repos(full_name)")
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<
      {
        status: "draft" | "published";
        source_prs: SourcePr[];
        workspaces: { slug: string } | null;
        repos: { full_name: string } | null;
      },
      { merge: true }
    >();
  if (!release) notFound();

  return (
    <>
      <div className="mb-8">
        <Link href="/app" className="text-sm text-fog hover:text-chalk">
          ← All releases
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">Edit release</h1>
        {release.repos && <p className="mt-1 font-mono text-sm text-fog">{release.repos.full_name}</p>}
      </div>

      <ReleaseEditor release={release} publicUrl={`/c/${release.workspaces?.slug}`} />

      {release.source_prs.length > 0 && (
        <details className="mt-10 rounded-2xl border border-line bg-panel p-5">
          <summary className="cursor-pointer text-sm font-medium">
            Written from {release.source_prs.length} merged pull requests
          </summary>
          <ul className="mt-4 grid gap-2 font-mono text-[13px]">
            {release.source_prs.map((pr) => (
              <li key={pr.number} className="flex gap-3">
                <a href={pr.url} target="_blank" className="text-marigold hover:underline">
                  #{pr.number}
                </a>
                <span className="truncate text-fog">{pr.title}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

export default function ReleasePage({ params }: PageProps<"/app/releases/[id]">) {
  return (
    <Suspense fallback={<div aria-busy className="h-96 animate-pulse rounded-2xl bg-panel" />}>
      <Editor params={params} />
    </Suspense>
  );
}
