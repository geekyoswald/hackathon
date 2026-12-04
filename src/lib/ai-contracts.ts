import { z } from "zod";
import {
  assessmentSchema,
  challengeSchema,
  extractedSchema,
  matchesSchema,
  workSuggestionsSchema,
  demoContent,
  demoSkills,
  demoAssessment,
  type ChallengeContent,
  type Submission,
} from "./talent";

// Request/response contracts and mock responses for the n8n endpoints (docs/n8n-contracts.md).
export const endpointSchema = z.enum([
  "extract-skills",
  "generate-challenge",
  "assess-submission",
  "match-candidates",
  "suggest-skills-from-work",
]);
export const requestSchema = z.object({
  endpoint: endpointSchema,
  input: z.record(z.string(), z.unknown()),
});
export type Endpoint = z.infer<typeof endpointSchema>;
const parseOutput = (endpoint: Endpoint, output: unknown) =>
  ({
    "extract-skills": extractedSchema,
    "generate-challenge": challengeSchema,
    "assess-submission": assessmentSchema,
    "match-candidates": matchesSchema,
    "suggest-skills-from-work": workSuggestionsSchema,
  })[endpoint].parse(output);
export const mock = (endpoint: z.infer<typeof endpointSchema>, input: Record<string, unknown>) => {
  if (endpoint === "extract-skills") {
    const clinical = String(input["description"] ?? "")
      .toLowerCase()
      .includes("clinical");
    return {
      skills: clinical
        ? [
            demoSkills[0],
            {
              skill_id: "clinical",
              name: "Clinical data interpretation",
              level: "intermediate",
              why: "Interpret sensor findings within a clinical domain without making unsupported claims.",
            },
            {
              skill_id: "privacy",
              name: "Data protection",
              level: "beginner",
              why: "Handle synthetic patient readings responsibly.",
            },
          ]
        : demoSkills,
    };
  }
  if (endpoint === "generate-challenge")
    return {
      ...demoContent,
      title:
        typeof input["title"] === "string"
          ? `Practical challenge: ${input["title"]}`
          : demoContent.title,
      ...(String(input["description"] ?? "")
        .toLowerCase()
        .includes("clinical")
        ? {
            context: "A medical technology team is exploring synthetic wearable sensor data.",
            instructions:
              "Identify signal anomalies and data-quality gaps. Explain uncertainty and avoid unsupported clinical claims.",
            deliverables: [
              "Reproducible analysis notebook",
              "Clinical interpretation and privacy note",
            ],
            evaluation_criteria: [
              {
                criterion: "Clinical interpretation",
                skill_id: "clinical",
                weight: 0.6,
                what_good_looks_like: "Explain sensor patterns and clinical limitations.",
              },
              {
                criterion: "Reproducible analysis",
                skill_id: "python",
                weight: 0.3,
                what_good_looks_like: "Readable analysis with explicit assumptions.",
              },
              {
                criterion: "Data protection",
                skill_id: "privacy",
                weight: 0.1,
                what_good_looks_like: "Use synthetic records and describe privacy precautions.",
              },
            ],
          }
        : {}),
    };
  if (endpoint === "assess-submission") {
    const submission = z
      .object({
        summary: z.string(),
        reflection: z.object({
          first_try: z.string(),
          changes_and_why: z.string(),
          more_time: z.string(),
        }),
      })
      .passthrough()
      .parse(input["submission"]);
    const challenge = z.record(z.string(), z.unknown()).parse(input["challenge"]);
    const content =
      challenge["content"] && typeof challenge["content"] === "object"
        ? challenge["content"]
        : challenge;
    const criteria = z
      .object({
        evaluation_criteria: z.array(z.object({ criterion: z.string(), skill_id: z.string() })),
      })
      .parse(content).evaluation_criteria;
    return {
      ...demoAssessment,
      results: criteria.map((r) => ({
        criterion: r.criterion,
        skill_id: r.skill_id,
        status: r.skill_id === "cleaning" ? "demonstrated" : "partially_demonstrated",
        evidence: [
          r.skill_id === "cleaning"
            ? `Reflection: ${submission.reflection.changes_and_why}`
            : `Submission summary: ${submission.summary}`,
        ],
        confidence: r.skill_id === "cleaning" ? "medium" : "low",
        reasoning:
          "Mock suggestion based on supplied narrative only; a reviewer must inspect the actual work.",
      })),
    };
  }
  if (endpoint === "suggest-skills-from-work") {
    const work = z
      .object({
        type: z.enum(["repo", "paper", "thesis"]),
        title: z.string(),
        description: z.string(),
        readme_or_abstract: z.string(),
        languages: z.array(z.string()).optional(),
      })
      .parse(input);
    const clinical = `${work.title} ${work.description} ${work.readme_or_abstract}`
      .toLowerCase()
      .match(/ecg|clinical|patient|medical/);
    const skills =
      work.type === "repo"
        ? clinical
          ? ["python", "testing"]
          : ["python", "git"]
        : ["research", "writing"];
    return {
      suggestions: skills.map((skill_id, index) => ({
        skill_id,
        level: index === 0 ? "intermediate" : "beginner",
        evidence:
          skill_id === "python"
            ? `${work.title} uses ${work.languages?.join(", ") || "programming"} in a reproducible workflow.`
            : skill_id === "research"
              ? "The work states a research question, method and limitations."
              : skill_id === "writing"
                ? "The abstract communicates methods and findings to a scholarly audience."
                : skill_id === "testing"
                  ? "The work describes comparisons that can be checked against synthetic examples."
                  : "The repository history and documentation show an organised, inspectable workflow.",
        confidence: index === 0 ? "medium" : "low",
      })),
    };
  }
  const parsed = z
    .object({
      requirement: z.object({ skills: z.array(z.object({ skill_id: z.string() })) }),
      candidates: z.array(
        z.object({
          student_id: z.string(),
          evidence: z.array(
            z.object({
              skill_id: z.string(),
              domain: z.string(),
              date: z.string(),
              evidence_level: z.enum(["Verified", "Reviewed", "Linked"]).optional(),
            }),
          ),
        }),
      ),
    })
    .parse(input);
  return {
    matches: parsed.candidates.map((c) => {
      const missing = parsed.requirement.skills.filter(
        (s) => !c.evidence.some((e) => e.skill_id === s.skill_id),
      );
      return {
        student_id: c.student_id,
        coverage:
          missing.length === 0
            ? "full"
            : missing.length < parsed.requirement.skills.length
              ? "partial"
              : "none",
        explanation:
          missing.length === 0
            ? "Shared evidence covers each requested skill. Check the evidence level and domain with the student."
            : `Missing shared evidence for ${missing.map((s) => s.skill_id).join(", ")}. This is a coverage suggestion, not a judgment of ability.`,
        flags: [
          ...(c.evidence.length &&
          !c.evidence.some(
            (e) =>
              (e.evidence_level ?? "Verified") === "Verified" &&
              e.domain === String(input["domain"] ?? "Logistics"),
          )
            ? ["Different domain"]
            : []),
          ...(c.evidence.some((e) => new Date(e.date) < new Date(Date.now() - 365 * 86400000))
            ? ["Evidence older than 12 months"]
            : []),
        ],
      };
    }),
    missing_skills: parsed.requirement.skills
      .filter(
        (s) => !parsed.candidates.some((c) => c.evidence.some((e) => e.skill_id === s.skill_id)),
      )
      .map((s) => s.skill_id),
  };
};

const ids = (value: unknown, key: string) =>
  new Set(
    z
      .array(z.record(z.string(), z.unknown()))
      .catch([])
      .parse(value)
      .map((v) => String(v[key])),
  );

/** Schema validation, then drop or reject anything that refers to data we never sent. */
export function validateOutput(
  endpoint: Endpoint,
  output: unknown,
  input: Record<string, unknown>,
) {
  const parsed = parseOutput(endpoint, output);
  if ("skills" in parsed || "suggestions" in parsed) {
    const catalog = ids(input["skill_catalog"], "id");
    if (!catalog.size) return parsed;
    return "skills" in parsed
      ? { skills: parsed.skills.filter((s) => catalog.has(s.skill_id)) }
      : { suggestions: parsed.suggestions.filter((s) => catalog.has(s.skill_id)) };
  }
  if ("matches" in parsed) {
    const sent = ids(input["candidates"], "student_id");
    return { ...parsed, matches: parsed.matches.filter((m) => sent.has(m.student_id)) };
  }
  if ("results" in parsed) {
    const challenge = z.record(z.string(), z.unknown()).catch({}).parse(input["challenge"]);
    const criteria = ids(challenge["evaluation_criteria"], "skill_id");
    if (parsed.results.some((r) => !criteria.has(r.skill_id)))
      throw new Error("The assessment refers to a skill that is not an evaluation criterion.");
  }
  return parsed;
}

/** The only fields of a challenge and submission that leave the platform for assessment. */
export const assessmentInput = (
  challenge: ChallengeContent,
  s: Pick<
    Submission,
    "repo_url" | "summary" | "reflection" | "checkpoint_note" | "supervisor_observations"
  > & { file_text?: string | null | undefined },
) => ({
  challenge,
  submission: {
    repo_url: s.repo_url,
    file_text: s.file_text ?? "",
    summary: s.summary,
    reflection: s.reflection,
    checkpoint_note: s.checkpoint_note,
    supervisor_observations: s.supervisor_observations,
  },
});
