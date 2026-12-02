import Logo from "./Logo";

const links = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "Changelog", href: "#changelog" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-line/60 bg-ink/85 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <a href="#" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <Logo className="size-7" />
          Shiplog
        </a>

        <ul className="hidden items-center gap-8 text-sm text-fog md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="transition-colors hover:text-chalk">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-4 text-sm">
          <a href="/login" className="hidden text-fog hover:text-chalk sm:inline">
            Sign in
          </a>
          <a
            href="#pricing"
            className="rounded-lg bg-marigold px-4 py-2 font-semibold text-ink transition hover:brightness-110"
          >
            Start free
          </a>
        </div>
      </nav>
    </header>
  );
}
