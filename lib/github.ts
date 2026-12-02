/**
 * Minimal GitHub REST client. Works without a token for public repos
 * (60 requests per hour per server IP). Set GITHUB_TOKEN for 5,000 per hour.
 */

export type PullRequest = {
  number: number;
  title: string;
  body: string;
  url: string;
  author: string;
  labels: string[];
  mergedAt: string;
};

type GitHubPull = {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  merged_at: string | null;
  user: { login: string } | null;
  labels: { name: string }[];
};

export class GitHubError extends Error {}

const REPO_RE = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/;

/** Accepts "owner/name" or a github.com URL and returns "owner/name", or null. */
export function parseRepoInput(input: string): string | null {
  let value = input.trim();
  const url = value.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/\s]+\/[^/\s#?]+)/i);
  if (url) value = url[1];
  value = value.replace(/\.git$/, "").replace(/\/+$/, "");
  return REPO_RE.test(value) ? value : null;
}

async function gh<T>(path: string): Promise<T> {
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "shiplog-app",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    cache: "no-store",
  });

  if (res.status === 404) throw new GitHubError("Repo not found. Shiplog can read public repos only for now.");
  if (res.status === 403 || res.status === 429) {
    throw new GitHubError("GitHub rate limit reached. Try again in a few minutes.");
  }
  if (!res.ok) throw new GitHubError(`GitHub returned ${res.status}.`);
  return (await res.json()) as T;
}

/** Confirms the repo exists and is public. Returns its canonical "owner/name". */
export async function getPublicRepo(fullName: string): Promise<string> {
  const repo = await gh<{ full_name: string; private: boolean }>(`/repos/${fullName}`);
  if (repo.private) throw new GitHubError("That repo is private. Shiplog can read public repos only for now.");
  return repo.full_name;
}

/** Keeps PRs merged after `since`, oldest first, at most `limit`. Exported for tests. */
export function selectMerged(pulls: GitHubPull[], since: Date, limit: number): PullRequest[] {
  return pulls
    .filter((p): p is GitHubPull & { merged_at: string } => !!p.merged_at && new Date(p.merged_at) > since)
    .sort((a, b) => a.merged_at.localeCompare(b.merged_at))
    .slice(-limit)
    .map((p) => ({
      number: p.number,
      title: p.title,
      body: (p.body ?? "").slice(0, 2000),
      url: p.html_url,
      author: p.user?.login ?? "unknown",
      labels: p.labels.map((l) => l.name),
      mergedAt: p.merged_at,
    }));
}

/** Pull requests merged since `since`, oldest first. */
export async function getMergedPullRequests(fullName: string, since: Date, limit = 40): Promise<PullRequest[]> {
  // Closed PRs sorted by last update cover every recent merge in one page.
  const pulls = await gh<GitHubPull[]>(
    `/repos/${fullName}/pulls?state=closed&sort=updated&direction=desc&per_page=100`,
  );
  return selectMerged(pulls, since, limit);
}
