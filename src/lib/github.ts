import { z } from "zod";
import type { LinkedWork } from "./talent";

/** Real GitHub OAuth needs a configured provider, so it is off unless explicitly enabled. */
export const githubOAuthEnabled = import.meta.env["VITE_GITHUB_OAUTH"] === "true";

const repoSchema = z.object({
  full_name: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  html_url: z.string(),
  stargazers_count: z.number(),
  pushed_at: z.string().nullable(),
  language: z.string().nullable(),
  languages_url: z.string(),
  fork: z.boolean(),
});

export type RepoWork = Pick<
  LinkedWork,
  "type" | "external_id" | "title" | "description" | "url" | "metadata"
>;

const headers = { Accept: "application/vnd.github+json" };

async function github(url: string, accept = headers.Accept) {
  const response = await fetch(url, {
    headers: { Accept: accept },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok)
    throw new Error(
      response.status === 403 || response.status === 429
        ? "GitHub rate limit reached. Please retry later."
        : `GitHub request failed (${response.status}).`,
    );
  return response;
}

/** Public repositories only; no token is sent. Limited to the 10 most recently pushed. */
export async function fetchPublicRepos(login: string): Promise<RepoWork[]> {
  const response = await github(
    `https://api.github.com/users/${encodeURIComponent(login)}/repos?sort=pushed&per_page=20&type=owner`,
  );
  const repos = z
    .array(repoSchema)
    .parse(await response.json())
    .filter((r) => !r.fork)
    .slice(0, 10);
  return Promise.all(
    repos.map(async (r) => {
      const languages = await github(r.languages_url)
        .then(async (v) => Object.keys(z.record(z.string(), z.number()).parse(await v.json())))
        .catch(() => (r.language ? [r.language] : []));
      return {
        type: "repo" as const,
        external_id: r.full_name,
        title: r.name,
        description: r.description ?? "",
        url: r.html_url,
        metadata: {
          languages,
          stars: r.stargazers_count,
          ...(r.pushed_at ? { last_commit: r.pushed_at.slice(0, 10) } : {}),
        },
      };
    }),
  );
}

/** Fetched only for repositories the student selects. A missing README is not an error. */
export async function fetchReadme(fullName: string) {
  try {
    const response = await github(
      `https://api.github.com/repos/${fullName}/readme`,
      "application/vnd.github.raw+json",
    );
    return (await response.text()).slice(0, 8000);
  } catch {
    return "";
  }
}
