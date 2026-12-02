import type { Metadata } from "next";
import Link from "next/link";
import Logo from "../components/Logo";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Shiplog" };

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line/60">
        <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Link href="/app" className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Logo className="size-7" />
            Shiplog
          </Link>
          <form action={signOut}>
            <button className="text-sm text-fog transition-colors hover:text-chalk">Sign out</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10">{children}</main>
    </div>
  );
}
