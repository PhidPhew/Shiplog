"use client";

import { useActionState, useState, useTransition } from "react";
import { Markdown } from "@/lib/markdown";
import { addRepo, createWorkspace, deleteRelease, generateDraft, saveRelease, type FormState } from "./actions";

const input =
  "w-full rounded-lg border border-line bg-ink px-3.5 py-2.5 text-chalk placeholder:text-fog/60 focus:border-marigold focus:outline-none";
const primary =
  "rounded-lg bg-marigold px-4 py-2.5 font-semibold text-ink transition hover:brightness-110 disabled:opacity-60";
const secondary =
  "rounded-lg border border-line px-4 py-2.5 font-medium text-chalk transition hover:border-fog disabled:opacity-60";

function ErrorText({ state }: { state: FormState }) {
  if (!state.error) return null;
  return (
    <p role="alert" className="mt-3 text-sm text-red-300">
      {state.error}
    </p>
  );
}

export function CreateWorkspaceForm() {
  const [state, action, pending] = useActionState(createWorkspace, {});
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);

  return (
    <form action={action} className="mt-8 grid max-w-md gap-5">
      <label className="grid gap-2 text-sm">
        <span className="font-medium">Team or product name</span>
        <input
          name="name"
          required
          maxLength={80}
          placeholder="Acme"
          className={input}
          onChange={(e) => {
            if (!touched) {
              setSlug(
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-+|-+$/g, "")
                  .slice(0, 40),
              );
            }
          }}
        />
      </label>
      <label className="grid gap-2 text-sm">
        <span className="font-medium">Public changelog URL</span>
        <div className="flex items-center rounded-lg border border-line bg-ink pl-3.5 focus-within:border-marigold">
          <span className="text-fog">/c/</span>
          <input
            name="slug"
            required
            maxLength={40}
            value={slug}
            onChange={(e) => {
              setTouched(true);
              setSlug(e.target.value.toLowerCase());
            }}
            placeholder="acme"
            className="w-full bg-transparent py-2.5 pr-3.5 text-chalk placeholder:text-fog/60 focus:outline-none"
          />
        </div>
      </label>
      <div>
        <button disabled={pending} className={primary}>
          {pending ? "Creating…" : "Create workspace"}
        </button>
        <ErrorText state={state} />
      </div>
    </form>
  );
}

export function AddRepoForm() {
  const [state, action, pending] = useActionState(addRepo, {});
  return (
    <form action={action}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          name="repo"
          required
          placeholder="https://github.com/owner/repo"
          aria-label="GitHub repo"
          className={input}
        />
        <button disabled={pending} className={`${secondary} shrink-0`}>
          {pending ? "Checking…" : "Connect repo"}
        </button>
      </div>
      <ErrorText state={state} />
    </form>
  );
}

export function GenerateButton({ repoId }: { repoId: string }) {
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  return (
    <div className="sm:text-right">
      <button
        disabled={pending}
        className={primary}
        onClick={() =>
          start(async () => {
            setState({});
            // On success the action redirects to the new draft.
            setState((await generateDraft(repoId)) ?? {});
          })
        }
      >
        {pending ? "Writing notes…" : "Draft release notes"}
      </button>
      {pending && <p className="mt-2 text-xs text-fog">Reading merged PRs. This takes about 20 seconds.</p>}
      <ErrorText state={state} />
    </div>
  );
}

type Release = {
  id: string;
  title: string;
  version: string | null;
  body: string;
  status: "draft" | "published";
};

export function ReleaseEditor({ release, publicUrl }: { release: Release; publicUrl: string }) {
  const [state, action, pending] = useActionState(saveRelease, {});
  const [title, setTitle] = useState(release.title);
  const [version, setVersion] = useState(release.version ?? "");
  const [body, setBody] = useState(release.body);
  const [deleting, startDelete] = useTransition();
  const published = release.status === "published";

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-2">
      <input type="hidden" name="id" value={release.id} />

      <div className="grid content-start gap-5">
        <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Title</span>
            <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} required className={input} />
          </label>
          <label className="grid gap-2 text-sm">
            <span className="font-medium">Version</span>
            <input name="version" value={version} onChange={(e) => setVersion(e.target.value)} maxLength={40} placeholder="v1.4" className={input} />
          </label>
        </div>
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Notes (Markdown)</span>
          <textarea
            name="body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={18}
            maxLength={20000}
            className={`${input} font-mono text-[13px] leading-6`}
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button name="intent" value="save" disabled={pending} className={secondary}>
            {pending ? "Saving…" : "Save"}
          </button>
          {published ? (
            <button name="intent" value="unpublish" disabled={pending} className={secondary}>
              Unpublish
            </button>
          ) : (
            <button name="intent" value="publish" disabled={pending} className={primary}>
              Publish
            </button>
          )}
          <button
            type="button"
            disabled={deleting}
            onClick={() => {
              if (confirm("Delete this release? This can't be undone.")) startDelete(() => deleteRelease(release.id));
            }}
            className="ml-auto text-sm text-fog hover:text-red-300"
          >
            Delete
          </button>
        </div>
        <ErrorText state={state} />
        {state.saved && !pending && (
          <p role="status" className="text-sm text-fog">
            Saved.{" "}
            {published && (
              <a href={publicUrl} target="_blank" className="text-marigold underline underline-offset-4">
                View public changelog
              </a>
            )}
          </p>
        )}
      </div>

      <article aria-label="Preview" className="rounded-2xl bg-paper p-7 text-paper-ink">
        <div className="flex items-baseline justify-between gap-4">
          {version ? (
            <span className="rounded-md bg-paper-ink px-2 py-0.5 font-mono text-xs text-paper">{version}</span>
          ) : (
            <span />
          )}
          <span className="font-serif text-sm italic opacity-70">{published ? "Published" : "Preview"}</span>
        </div>
        <h2 className="mt-4 font-serif text-2xl font-semibold">{title || "Untitled release"}</h2>
        <div className="notes mt-3">
          <Markdown source={body} />
        </div>
      </article>
    </form>
  );
}
