import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const doiSchema = z
  .string()
  .trim()
  .regex(/^10\.\d{4,9}\/\S+$/i, "Enter a DOI such as 10.1234/example.")
  .max(300);

const openAlexSchema = z.object({
  doi: z.string().nullish(),
  title: z.string().nullish(),
  publication_year: z.number().nullish(),
  authorships: z
    .array(z.object({ author: z.object({ display_name: z.string() }).passthrough() }))
    .default([]),
  primary_location: z
    .object({ source: z.object({ display_name: z.string() }).nullish() })
    .nullish(),
  abstract_inverted_index: z.record(z.string(), z.array(z.number())).nullish(),
});

function abstractText(index: Record<string, number[]> | null | undefined) {
  if (!index) return "";
  const words: [number, string][] = [];
  for (const [word, positions] of Object.entries(index))
    for (const position of positions) words.push([position, word]);
  return words
    .sort((a, b) => a[0] - b[0])
    .map(([, word]) => word)
    .join(" ")
    .slice(0, 12000);
}

export const lookupDoi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { doi: string }) => doiSchema.parse(input.doi))
  .handler(async ({ data: doi, context }) => {
    const { data: student } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "student",
    });
    if (!student) throw new Error("Only student accounts can add linked work.");
    const response = await fetch(
      `https://api.openalex.org/works/doi:${encodeURIComponent(doi).replaceAll("%2F", "/")}`,
      {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(20000),
        redirect: "manual",
      },
    );
    if (!response.ok) {
      console.error(`OpenAlex [${response.status}]: ${await response.text()}`);
      throw new Error(
        response.status === 404
          ? "OpenAlex could not find that DOI."
          : `OpenAlex request failed (${response.status}). Please retry.`,
      );
    }
    const work = openAlexSchema.parse(await response.json());
    if (!work.title) throw new Error("OpenAlex returned no title for this DOI.");
    return {
      doi,
      title: work.title,
      authors: work.authorships.map((a) => a.author.display_name),
      year: work.publication_year ?? null,
      venue: work.primary_location?.source?.display_name ?? null,
      abstract: abstractText(work.abstract_inverted_index),
      url: work.doi ?? `https://doi.org/${doi}`,
    };
  });
