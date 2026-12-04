import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assessmentSchema } from "./talent";
import type { Json } from "@/integrations/supabase/types";
export const submitWork = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z
      .object({
        challenge_id: z.string().uuid(),
        repo_url: z.union([z.literal(""), z.url().refine((s) => new URL(s).protocol === "https:")]),
        file_path: z.string().max(500).optional(),
        file_text: z.string().max(40000).optional(),
        summary: z.string().trim().min(20).max(5000),
        reflection: z.object({
          first_try: z.string().trim().min(10).max(3000),
          changes_and_why: z.string().trim().min(10).max(3000),
          more_time: z.string().trim().min(10).max(3000),
        }),
        checkpoint_note: z.string().max(3000),
        supervisor_observations: z.string().max(3000),
      })
      .refine((d) => d.repo_url || d.file_path, {
        message: "Add a repository link or upload a file.",
      }),
  )
  .handler(async ({ data, context }) => {
    if (data.file_path && !data.file_path.startsWith(context.userId + "/"))
      throw new Error("Invalid upload ownership.");
    const result = await context.supabase
      .from("submissions")
      .insert({
        challenge_id: data.challenge_id,
        summary: data.summary,
        reflection: data.reflection,
        checkpoint_note: data.checkpoint_note,
        supervisor_observations: data.supervisor_observations,
        repo_url: data.repo_url || null,
        student_id: context.userId,
        ...(data.file_path ? { file_path: data.file_path } : {}),
        ...(data.file_text ? { file_text: data.file_text } : {}),
      })
      .select("id")
      .single();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });
export const validateSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), assessment: assessmentSchema }))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "reviewer",
    });
    if (role.error || !role.data)
      throw new Error("Only a university reviewer can validate evidence.");
    const sub = await context.supabase
      .from("submissions")
      .select("*,challenges(title,domain,content)")
      .eq("id", data.id)
      .single();
    if (sub.error) throw new Error(sub.error.message);
    if (!sub.data.ai_assessment) throw new Error("Assess the submission before human validation.");
    if (sub.data.human_assessment) throw new Error("This submission has already been validated.");
    const criteria = z
      .object({
        evaluation_criteria: z.array(z.object({ criterion: z.string(), skill_id: z.string() })),
      })
      .parse(sub.data.challenges?.content).evaluation_criteria;
    if (
      data.assessment.results.length !== criteria.length ||
      data.assessment.results.some(
        (r) => !criteria.some((c) => c.skill_id === r.skill_id && c.criterion === r.criterion),
      )
    )
      throw new Error("Validate each challenge criterion; unrelated skills cannot be added.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin.rpc("approve_submission", {
      _submission_id: data.id,
      _reviewer_id: context.userId,
      _assessment: data.assessment as Json,
    });
    if (result.error) throw new Error(result.error.message);
    return { ok: true };
  });
