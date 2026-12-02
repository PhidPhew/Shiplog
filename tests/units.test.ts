import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parseRepoInput, selectMerged } from "@/lib/github";
import { Markdown } from "@/lib/markdown";
import { buildPrompt } from "@/lib/release-notes";

describe("parseRepoInput", () => {
  it.each([
    ["vercel/next.js", "vercel/next.js"],
    ["https://github.com/supabase/supabase", "supabase/supabase"],
    ["github.com/owner/repo.git", "owner/repo"],
    ["https://github.com/owner/repo/pulls?q=1", "owner/repo"],
    ["  owner/repo/  ", "owner/repo"],
  ])("%s -> %s", (input, expected) => {
    expect(parseRepoInput(input)).toBe(expected);
  });

  it.each(["", "owner", "../etc/passwd", "owner/repo/extra", "own er/repo"])("rejects %j", (input) => {
    expect(parseRepoInput(input)).toBeNull();
  });
});

describe("selectMerged", () => {
  const pull = (number: number, merged_at: string | null) => ({
    number,
    title: `PR ${number}`,
    body: null,
    html_url: `https://github.com/o/r/pull/${number}`,
    merged_at,
    user: { login: "dev" },
    labels: [],
  });

  it("keeps merged PRs after the cutoff, oldest first, newest when over the limit", () => {
    const pulls = [
      pull(1, "2026-11-01T00:00:00Z"), // before cutoff
      pull(2, null), // closed without merging
      pull(5, "2026-11-20T00:00:00Z"),
      pull(3, "2026-11-10T00:00:00Z"),
      pull(4, "2026-11-15T00:00:00Z"),
    ];
    const out = selectMerged(pulls, new Date("2026-11-05T00:00:00Z"), 2);
    expect(out.map((p) => p.number)).toEqual([4, 5]);
    expect(out[0].body).toBe("");
  });
});

describe("Markdown", () => {
  const html = (source: string) => renderToStaticMarkup(createElement(Markdown, { source }));

  it("renders headings, bullets and inline styles", () => {
    expect(html("## New\n- **Dark mode** for `settings`\n- Faster search\n\nThanks!")).toBe(
      "<h2>New</h2><ul><li><strong>Dark mode</strong> for <code>settings</code></li><li>Faster search</li></ul><p>Thanks!</p>",
    );
  });

  it("escapes HTML instead of running it", () => {
    expect(html('<img src=x onerror="alert(1)">')).toBe(
      "<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</p>",
    );
  });
});

describe("buildPrompt", () => {
  it("wraps every pull request as data", () => {
    const prompt = buildPrompt("o/r", [
      { number: 7, title: "Add export", body: "Adds CSV", url: "", author: "a", labels: ["feature"], mergedAt: "2026-11-20" },
    ]);
    expect(prompt).toContain('<pull_request number="7" merged_at="2026-11-20" labels="feature">');
    expect(prompt).toContain("<title>Add export</title>");
    expect(prompt).toContain("1 merged pull requests");
  });
});
