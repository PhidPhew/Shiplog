"use client";

import { useState } from "react";

type Plan = {
  name: string;
  monthly: number;
  blurb: string;
  items: string[];
  cta: string;
  featured?: boolean;
};

const plans: Plan[] = [
  {
    name: "Free",
    monthly: 0,
    blurb: "For side projects and trying it out.",
    items: ["1 repository", "Hosted changelog page", "Shiplog branding"],
    cta: "Start free",
  },
  {
    name: "Team",
    monthly: 19,
    blurb: "For product teams shipping every week.",
    items: [
      "Unlimited repositories",
      "Voice matching",
      "Slack approvals",
      "In-app widget",
      "Custom domain",
    ],
    cta: "Start 14-day trial",
    featured: true,
  },
  {
    name: "Business",
    monthly: 79,
    blurb: "For companies with several products.",
    items: [
      "Everything in Team",
      "Developer and customer versions",
      "SSO",
      "Priority support",
    ],
    cta: "Talk to us",
  },
];

export default function Pricing() {
  const [yearly, setYearly] = useState(false);
  // รายปีลด 20%
  const price = (m: number) => (yearly ? Math.round(m * 0.8) : m);

  return (
    <section id="pricing" className="border-t border-line/60">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Start free, upgrade when your team grows
          </h2>
          <label className="flex cursor-pointer items-center gap-3 text-sm text-fog">
            <span>Monthly</span>
            <button
              role="switch"
              aria-checked={yearly}
              aria-label="Bill yearly"
              onClick={() => setYearly((v) => !v)}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                yearly ? "bg-marigold" : "bg-line"
              }`}
            >
              <span
                className={`absolute left-0 top-0.5 size-5 rounded-full bg-chalk transition-transform ${
                  yearly ? "translate-x-5.5" : "translate-x-0.5"
                }`}
              />
            </button>
            <span>
              Yearly <span className="text-marigold">save 20%</span>
            </span>
          </label>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`flex flex-col rounded-2xl border p-7 ${
                p.featured ? "border-marigold bg-panel" : "border-line"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold">{p.name}</h3>
                {p.featured && (
                  <span className="text-sm text-marigold">Most popular</span>
                )}
              </div>
              <p className="mt-2 text-sm text-fog">{p.blurb}</p>
              <p className="mt-6">
                <span className="text-5xl font-extrabold tracking-tight">
                  ${price(p.monthly)}
                </span>
                {p.monthly > 0 && <span className="text-fog"> /month</span>}
              </p>
              {yearly && p.monthly > 0 && (
                <p className="mt-1 text-sm text-fog">billed yearly</p>
              )}
              <ul className="mt-6 flex-1 space-y-2 text-sm">
                {p.items.map((it) => (
                  <li key={it} className="flex gap-2">
                    <span aria-hidden className="text-marigold">
                      ✓
                    </span>
                    {it}
                  </li>
                ))}
              </ul>
              <a
                href="#"
                className={`mt-8 rounded-xl px-5 py-3 text-center font-semibold transition ${
                  p.featured
                    ? "bg-marigold text-ink hover:brightness-110"
                    : "border border-line hover:border-fog"
                }`}
              >
                {p.cta}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
