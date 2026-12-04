import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  assessmentSchema,
  challengeSchema,
  extractedSchema,
  matchesSchema,
  workSuggestionsSchema,
  demoContent,
  demoSkills,
  demoAssessment,
  pendingReviewStatus,
} from "./talent";
import type { Json } from "@/integrations/supabase/types";
const endpointSchema = z.enum([
  "extract-skills",
  "generate-challenge",
  "assess-submission",
  "match-candidates",
  "suggest-skills-from-work",
]);
const requestSchema = z.object({
  endpoint: endpointSchema,
  input: z.record(z.string(), z.unknown()),
});
const validateOutput = (endpoint: z.infer<typeof endpointSchema>, output: unknown) =>
  ({
    "extract-skills": extractedSchema,
    "generate-challenge": challengeSchema,
    "assess-submission": assessmentSchema,
    "match-candidates": matchesSchema,
    "suggest-skills-from-work": workSuggestionsSchema,
  })[endpoint].parse(output);
const mock = (endpoint: z.infer<typeof endpointSchema>, input: Record<string, unknown>) => {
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
        status: "partially_demonstrated",
        evidence: [
          r.skill_id === "cleaning"
            ? `Reflection: ${submission.reflection.changes_and_why}`
            : `Submission summary: ${submission.summary}`,
        ],
        confidence: "low",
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
            ? "Reviewed evidence covers each requested skill. Confirm domain suitability with the student."
            : `Missing reviewed evidence for ${missing.map((s) => s.skill_id).join(", ")}. This is a coverage suggestion, not a judgment of ability.`,
        flags: [
          ...(c.evidence.some((e) => e.domain !== String(input["domain"] ?? "Logistics"))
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
// Public demo accepts synthetic narratives only and cannot reach n8n or private records.
export const demoAiProxy = createServerFn({ method: "POST" })
  .inputValidator(requestSchema)
  .handler(async ({ data }) => {
    if (JSON.stringify(data.input).length > 40000) throw new Error("Demo input is too large");
    return validateOutput(data.endpoint, mock(data.endpoint, data.input));
  });
export const aiProxy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(requestSchema)
  .handler(async ({ data, context }) => {
    const needed =
      data.endpoint === "match-candidates"
        ? "admin"
        : data.endpoint === "assess-submission" || data.endpoint === "suggest-skills-from-work"
          ? "student"
          : "company";
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (roleError) throw new Error(roleError.message);
    if (
      !roles?.some(
        (r) =>
          r.role === needed || (r.role === "reviewer" && data.endpoint === "assess-submission"),
      )
    )
      throw new Error("This action is not available for your account role.");
    if (JSON.stringify(data.input).length > 100000) throw new Error("Request is too large");
    // All private AI payloads are reconstructed from RLS-readable records; caller cannot supply candidate evidence.
    let input: Record<string, unknown> = data.input;
    if (data.endpoint === "match-candidates") {
      const req = await context.supabase
        .from("requirements")
        .select("title,description,skills")
        .eq("id", String(data.input["requirement_id"]))
        .single();
      if (req.error) throw new Error(req.error.message);
      const ev = await context.supabase
        .from("evidence")
        .select("student_id,skill_id,level,domain,created_at,challenge_title")
        .eq("visible", true)
        .limit(500);
      if (ev.error) throw new Error(ev.error.message);
      const groups = new Map<string, unknown[]>();
      for (const e of ev.data) {
        const list = groups.get(e.student_id) ?? [];
        list.push({
          skill_id: e.skill_id,
          level: e.level,
          domain: e.domain,
          date: e.created_at,
          challenge_title: e.challenge_title,
        });
        groups.set(e.student_id, list);
      }
      const [sharedWork, sharedSkills] = await Promise.all([
        context.supabase
          .from("linked_work")
          .select("id,student_id,title,created_at,metadata")
          .eq("visible", true)
          .limit(500),
        context.supabase
          .from("work_skill_suggestions")
          .select("work_id,skill_id,level,status")
          .in("status", ["confirmed", "reviewed"])
          .limit(1000),
      ]);
      if (sharedWork.error) throw new Error(sharedWork.error.message);
      if (sharedSkills.error) throw new Error(sharedSkills.error.message);
      for (const skill of sharedSkills.data) {
        const work = sharedWork.data.find((w) => w.id === skill.work_id);
        if (!work) continue;
        const list = groups.get(work.student_id) ?? [];
        list.push({
          skill_id: skill.skill_id,
          level: skill.level,
          domain: "External work",
          date: work.created_at,
          challenge_title: work.title,
          evidence_level: skill.status === "reviewed" ? "Reviewed" : "Linked",
        });
        groups.set(work.student_id, list);
      }
      input = {
        requirement: req.data,
        candidates: Array.from(groups, ([student_id, evidence]) => ({ student_id, evidence })),
      };
    } else if (data.endpoint === "assess-submission") {
      const sub = await context.supabase
        .from("submissions")
        .select("*")
        .eq("id", String(data.input["submission_id"]))
        .single();
      if (sub.error) throw new Error(sub.error.message);
      const challenge = await context.supabase
        .from("challenges")
        .select("*")
        .eq("id", sub.data.challenge_id)
        .single();
      if (challenge.error) throw new Error(challenge.error.message);
      input = {
        challenge: challenge.data,
        submission: {
          repo_url: sub.data.repo_url,
          file_text: sub.data.file_text,
          summary: sub.data.summary,
          reflection: sub.data.reflection,
          checkpoint_note: sub.data.checkpoint_note,
          supervisor_observations: sub.data.supervisor_observations,
        },
      };
    } else if (data.endpoint === "suggest-skills-from-work") {
      const work = await context.supabase
        .from("linked_work")
        .select("*")
        .eq("id", String(data.input["work_id"]))
        .eq("student_id", context.userId)
        .single();
      if (work.error) throw new Error(work.error.message);
      if (work.data.type === "link")
        throw new Error("Plain links cannot receive skill suggestions.");
      const skills = await context.supabase.from("skills").select("id,name").limit(100);
      if (skills.error) throw new Error(skills.error.message);
      const metadata = z.record(z.string(), z.unknown()).parse(work.data.metadata);
      input = {
        type: z.enum(["repo", "paper", "thesis"]).parse(work.data.type),
        title: work.data.title,
        description: work.data.description,
        readme_or_abstract: String(
          metadata["readme"] ?? metadata["abstract"] ?? work.data.description,
        ),
        ...(Array.isArray(metadata["languages"])
          ? { languages: z.array(z.string()).parse(metadata["languages"]) }
          : {}),
        skill_catalog: skills.data,
      };
    } else {
      const req = await context.supabase
        .from("requirements")
        .select("*")
        .eq("id", String(data.input["requirement_id"]))
        .eq("owner_id", context.userId)
        .single();
      if (req.error) throw new Error(req.error.message);
      const skills = await context.supabase.from("skills").select("id,name").limit(100);
      if (skills.error) throw new Error(skills.error.message);
      input = {
        requirement_id: req.data.id,
        title: req.data.title,
        description: req.data.description,
        ...(data.endpoint === "extract-skills"
          ? { skill_catalog: skills.data }
          : {
              skills: req.data.skills,
              challenge_type: z.enum(["digital", "physical"]).parse(data.input["challenge_type"]),
              ...(typeof data.input["feedback"] === "string"
                ? { feedback: data.input["feedback"].slice(0, 2000) }
                : {}),
            }),
      };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const setting = await context.supabase
      .from("app_settings")
      .select("mock_ai")
      .eq("id", "global")
      .single();
    if (setting.error) throw new Error(setting.error.message);
    const started = Date.now();
    let output: unknown = null;
    let status = "success";
    try {
      const useMock = process.env["MOCK_AI"] === "true" || setting.data.mock_ai;
      if (useMock) output = mock(data.endpoint, input);
      else {
        const base = process.env["N8N_BASE_URL"];
        const secret = process.env["N8N_SECRET"];
        if (!base || !secret)
          throw new Error(
            "n8n is not connected. Enable mock responses or configure the n8n secrets.",
          );
        const url = new URL(base);
        if (url.protocol !== "https:") throw new Error("n8n requires a secure HTTPS URL.");
        const response = await fetch(`${base.replace(/\/$/, "")}/${data.endpoint}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-api-key": secret },
          body: JSON.stringify(input),
          signal: AbortSignal.timeout(60000),
          redirect: "manual",
        });
        if (!response.ok) {
          const body = await response.text();
          console.error(`n8n [${response.status}]: ${body}`);
          throw new Error(`n8n request failed (${response.status}). Please retry.`);
        }
        output = await response.json();
      }
      const validated = validateOutput(data.endpoint, output);
      if (data.endpoint === "assess-submission") {
        const saved = await supabaseAdmin
          .from("submissions")
          .update({ ai_assessment: validated as Json, status: pendingReviewStatus })
          .eq("id", String(data.input["submission_id"]))
          .is("human_assessment", null);
        if (saved.error) throw new Error(saved.error.message);
      }
      if (data.endpoint === "suggest-skills-from-work") {
        const workId = String(data.input["work_id"]);
        const cleared = await supabaseAdmin
          .from("work_skill_suggestions")
          .delete()
          .eq("work_id", workId)
          .eq("status", "suggested");
        if (cleared.error) throw new Error(cleared.error.message);
        const existing = await supabaseAdmin
          .from("work_skill_suggestions")
          .select("skill_id")
          .eq("work_id", workId)
          .in("status", ["confirmed", "reviewed"]);
        if (existing.error) throw new Error(existing.error.message);
        const kept = new Set(existing.data.map((s) => s.skill_id));
        const additions = workSuggestionsSchema
          .parse(validated)
          .suggestions.filter((s) => !kept.has(s.skill_id));
        if (additions.length) {
          const inserted = await supabaseAdmin.from("work_skill_suggestions").insert(
            additions.map((s) => ({
              work_id: workId,
              student_id: context.userId,
              skill_id: s.skill_id,
              level: s.level,
              evidence: s.evidence,
              confidence: s.confidence,
            })),
          );
          if (inserted.error) throw new Error(inserted.error.message);
        }
      }
      return validated;
    } catch (error) {
      status = "error";
      console.error("AI response validation or request failed", error);
      throw error;
    } finally {
      const log = await supabaseAdmin.from("ai_calls").insert({
        user_id: context.userId,
        endpoint: data.endpoint,
        input: input as NonNullable<Json>,
        output: output as Json,
        status,
        duration_ms: Date.now() - started,
      });
      if (log.error) console.error("AI log failed", log.error.message);
    }
  });
