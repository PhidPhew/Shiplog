import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { changelogTag } from "@/lib/changelog-tag";
import { Markdown } from "@/lib/markdown";
import { createPublicClient } from "@/lib/supabase/server";
import Logo from "../../components/Logo";

type Entry = {
  workspace_name: string;
  release_id: string;
  version: string | null;
  title: string;
  body: string;
  published_at: string;
};

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" });

/**
 * Published releases for one team. Cached, and refreshed the moment someone in
 * that team publishes or edits a release (see updateTag in app/app/actions.ts).
 */
async function getChangelog(slug: string): Promise<Entry[]> {
  "use cache";
  cacheTag(changelogTag(slug));
  cacheLife("hours");

  const { data, error } = await createPublicClient().rpc("public_changelog", { ws_slug: slug });
  if (error) throw error;
  return (data ?? []) as Entry[];
}

async function Changelog({ params }: { params: PageProps<"/c/[slug]">["params"] }) {
  const { slug } = await params;
  const entries = /^[a-z0-9-]{1,40}$/.test(slug) ? await getChangelog(slug) : [];
  const name = entries[0]?.workspace_name ?? slug;

  return (
    <>
      <header className="mb-12">
        <p className="font-mono text-sm text-fog">Changelog</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.03em] sm:text-5xl">What&apos;s new in {name}</h1>
      </header>

      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-10 text-center text-fog">Nothing published yet.</p>
      ) : (
        <ol className="grid gap-10">
          {entries.map((e) => (
            <li key={e.release_id} className="grid gap-3 sm:grid-cols-[9rem_1fr] sm:gap-8">
              <div className="sm:pt-7">
                <time dateTime={e.published_at} className="text-sm text-fog">
                  {dateFormat.format(new Date(e.published_at))}
                </time>
              </div>
              <article className="rounded-2xl bg-paper p-7 text-paper-ink">
                {e.version && (
                  <span className="rounded-md bg-paper-ink px-2 py-0.5 font-mono text-xs text-paper">{e.version}</span>
                )}
                <h2 className={`${e.version ? "mt-4" : ""} font-serif text-2xl font-semibold`}>{e.title}</h2>
                <div className="notes mt-3">
                  <Markdown source={e.body} />
                </div>
              </article>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

export default function ChangelogPage({ params }: PageProps<"/c/[slug]">) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <Suspense fallback={<div aria-busy className="h-96 animate-pulse rounded-2xl bg-panel" />}>
        <Changelog params={params} />
      </Suspense>
      <footer className="mt-16 border-t border-line/60 pt-6 text-sm text-fog">
        <Link href="/" className="inline-flex items-center gap-2 hover:text-chalk">
          <Logo className="size-5" /> Written with Shiplog
        </Link>
      </footer>
    </div>
  );
}
