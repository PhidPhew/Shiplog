import type { CSSProperties } from "react";

// ฝั่ง "เครื่อง": commit ดิบที่ merge แล้ว
const commits = [
  { pr: "#482", msg: "feat(export): add csv option to reports" },
  { pr: "#485", msg: "feat(reports): date range picker" },
  { pr: "#487", msg: "fix: null check in useAuth hook" },
  { pr: "#488", msg: "fix(ui): modal z-index on safari" },
  { pr: "#489", msg: "chore: bump deps" },
];

// ใช้ CSS variable --d เป็น delay ของ animation แต่ละบรรทัด
const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

export default function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-10 lg:pt-16">
      {/* ซ้าย: ข้อความ */}
      <div>
        <h1 className="text-5xl font-extrabold leading-[0.95] tracking-[-0.035em] sm:text-6xl xl:text-7xl">
          Release notes that write themselves.
        </h1>
        <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-fog">
          Shiplog reads your merged pull requests and drafts clear, on-brand
          changelogs in seconds. Review in Slack, publish in one click.
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
          <a
            href="#pricing"
            className="rounded-xl bg-marigold px-6 py-3.5 font-semibold text-ink transition hover:brightness-110"
          >
            Connect GitHub, it&apos;s free
          </a>
          <a
            href="#product"
            className="font-medium text-chalk underline decoration-line underline-offset-[6px] hover:decoration-marigold"
          >
            See it on a real release
          </a>
        </div>
        <p className="mt-4 text-sm text-fog">Free for one repo. No credit card needed.</p>
      </div>

      {/* ขวา: เวที commit → กระดาษ วางซ้อนกันให้เห็นตั้งแต่จอแรก */}
      <div className="relative min-w-0">
        <div className="rounded-2xl border border-line bg-panel p-5 pb-16 font-mono text-[12.5px] leading-7 sm:mr-16">
          <p className="mb-2 text-fog">5 pull requests merged into main</p>
          <ul>
            {commits.map((c, i) => (
              <li key={c.pr} className="commit-line flex gap-3" style={delay(0.8 + i * 0.45)}>
                <span className="text-marigold">{c.pr}</span>
                <span className="truncate">{c.msg}</span>
              </li>
            ))}
          </ul>
        </div>

        <article
          aria-label="Release note drafted by Shiplog"
          className="relative -mt-10 rounded-2xl bg-paper p-6 text-paper-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] sm:ml-14 sm:p-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="rounded-md bg-paper-ink px-2 py-0.5 font-mono text-xs text-paper">
              v2.14
            </span>
            <span className="font-serif text-sm italic opacity-70">
              Drafted by Shiplog, waiting for approval
            </span>
          </div>

          <h2 className="note-line mt-4 font-serif text-2xl font-semibold" style={delay(1.0)}>
            Export your reports to CSV
          </h2>
          <p className="note-line mt-1.5 font-serif text-[17px] leading-relaxed" style={delay(1.6)}>
            Download any report as a CSV and pick a custom date range before
            exporting. Great for month-end reviews.
          </p>

          <h3 className="note-line mt-5 font-serif text-lg font-semibold" style={delay(2.3)}>
            Fixes
          </h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 font-serif text-[17px] leading-relaxed">
            <li className="note-line" style={delay(2.7)}>
              Sign-in no longer fails after a session expires.
            </li>
            <li className="note-line" style={delay(3.1)}>
              Dialogs now display correctly in Safari.
            </li>
          </ul>

          <p className="note-line mt-5 border-t border-paper-ink/15 pt-3 text-sm opacity-70" style={delay(3.6)}>
            Hidden from customers: 1 internal change (dependency updates).
          </p>
        </article>
      </div>
    </section>
  );
}
