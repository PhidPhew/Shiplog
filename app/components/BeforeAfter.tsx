"use client";

import { useState } from "react";

// section นี้ต้องมี state (สลับ 2 มุมมอง) เลยเป็น client component
type View = "raw" | "shiplog";

// ใช้ตัวอย่างคนละชุดกับ hero เพื่อไม่ให้หน้าเว็บพูดซ้ำ
const rawCommits = [
  "feat(slack): post release drafts to channel for approval",
  "perf: cache repo metadata for 10m",
  "feat(api): add pagination to /v1/releases",
  "fix: webhook retries ran twice on timeout",
  "refactor: split release-builder into modules",
  "test: e2e for publish flow",
];

export default function BeforeAfter() {
  const [view, setView] = useState<View>("raw");

  return (
    <section id="product" className="border-t border-line/60">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">See the difference</h2>

          {/* ปุ่มสลับ: ใช้ role="tablist" ให้ screen reader เข้าใจ */}
          <div role="tablist" aria-label="Compare output" className="inline-flex rounded-xl border border-line bg-panel p-1 text-sm">
            {(
              [
                ["raw", "Raw commits"],
                ["shiplog", "Written by Shiplog"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={view === key}
                onClick={() => setView(key)}
                className={`rounded-lg px-4 py-2 font-medium transition-colors ${
                  view === key ? "bg-chalk text-ink" : "text-fog hover:text-chalk"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 min-h-[340px]">
          {view === "raw" ? (
            <div className="rounded-2xl border border-line bg-panel p-6 font-mono text-sm leading-8 sm:p-8">
              {rawCommits.map((c) => (
                <p key={c} className="truncate">
                  {c}
                </p>
              ))}
              <p className="mt-6 font-display text-base text-fog">
                This is what your customers see when nobody writes release notes.
              </p>
            </div>
          ) : (
            <article className="rounded-2xl bg-paper p-6 text-paper-ink sm:p-8">
              <span className="rounded-md bg-paper-ink px-2 py-0.5 font-mono text-xs text-paper">
                v2.15
              </span>
              <h3 className="mt-4 font-serif text-2xl font-semibold">
                Approve releases without leaving Slack
              </h3>
              <p className="mt-2 max-w-[60ch] font-serif text-[17px] leading-relaxed">
                Drafts now arrive in the Slack channel you pick. Approve, edit, or send one
                back to the team with a single click.
              </p>
              <h4 className="mt-6 font-serif text-lg font-semibold">Improvements</h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 font-serif text-[17px] leading-relaxed">
                <li>Repository pages load noticeably faster.</li>
                <li>The Releases API now supports pagination.</li>
              </ul>
              <h4 className="mt-6 font-serif text-lg font-semibold">Fixes</h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 font-serif text-[17px] leading-relaxed">
                <li>Webhooks no longer fire twice when GitHub is slow to respond.</li>
              </ul>
              <p className="mt-6 border-t border-paper-ink/15 pt-4 text-sm opacity-70">
                Shiplog hid 2 internal changes (a refactor and new tests) your users
                don&apos;t need to see.
              </p>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
