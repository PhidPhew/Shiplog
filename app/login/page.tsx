import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Logo from "../components/Logo";
import { signInWithGitHub } from "./actions";

export const metadata: Metadata = { title: "Sign in · Shiplog" };

async function ErrorNote({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="mt-6 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
      GitHub sign-in didn&apos;t finish. Try again.
    </p>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-panel p-8">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <Logo className="size-7" />
          Shiplog
        </Link>
        <h1 className="mt-8 text-2xl font-bold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-fog">
          Use your GitHub account. Shiplog only reads public repos you connect.
        </p>

        <Suspense>
          <ErrorNote searchParams={searchParams} />
        </Suspense>

        <form action={signInWithGitHub} className="mt-8">
          <button className="flex w-full items-center justify-center gap-3 rounded-xl bg-marigold px-5 py-3 font-semibold text-ink transition hover:brightness-110">
            <svg viewBox="0 0 16 16" aria-hidden className="size-5" fill="currentColor">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
            </svg>
            Continue with GitHub
          </button>
        </form>
      </div>
    </main>
  );
}
