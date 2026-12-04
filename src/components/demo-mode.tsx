import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { LoaderCircle, Play, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTalent } from "./talent-context";
import { assessmentInput } from "@/lib/ai-contracts";
import {
  assessmentSchema,
  catalog,
  challengeSchema,
  demoCompanyName,
  initialRequirements,
  evidenceFromApproval,
  extractedSchema,
  pendingReviewStatus,
} from "@/lib/talent";
import {
  storyChallenge,
  storyIds,
  storyRequirement,
  storySteps,
  storySubmission,
} from "@/lib/demo-story";

/** Prepares the data each step needs (only if the presenter has not done it by hand), then shows it. */
function useDemoStory() {
  const t = useTalent();
  const navigate = useNavigate();
  const [working, setWorking] = useState(false);

  async function enter(step: number) {
    if (step === 0) {
      t.resetDemo();
      t.setRequirements((list) => [storyRequirement, ...list]);
      t.setRole("Company");
      t.addAudit("Requirement created", null, storyRequirement, demoCompanyName);
      await navigate({ to: "/requirements", search: { id: storyIds.requirement } });
    }
    if (step === 1) {
      let challenge = t.challenges.find((c) => c.id === storyIds.challenge);
      if (!challenge) {
        const input = {
          requirement_id: storyRequirement.id,
          title: storyRequirement.title,
          description: storyRequirement.description,
        };
        const { skills } = extractedSchema.parse(
          await t.runAi("extract-skills", { ...input, skill_catalog: catalog }),
        );
        const content = challengeSchema.parse(
          await t.runAi("generate-challenge", { ...input, skills, challenge_type: "digital" }),
        );
        const created = storyChallenge(
          content,
          skills.map((s) => s.skill_id),
        );
        t.setRequirements((list) =>
          list.map((r) =>
            r.id === storyIds.requirement ? { ...r, skills, status: "In review" } : r,
          ),
        );
        t.setChallenges((list) => [created, ...list]);
        challenge = created;
      }
      t.setRole("Company");
      await navigate({ to: "/review", search: { challenge: storyIds.challenge } });
    }
    if (step === 2) {
      const challenge = t.challenges.find((c) => c.id === storyIds.challenge);
      if (challenge?.status === "Rejected")
        throw new Error("You rejected this draft. Reset demo data to run the story again.");
      if (challenge && challenge.status !== "Published") {
        t.setChallenges((list) =>
          list.map((c) => (c.id === challenge.id ? { ...c, status: "Published" } : c)),
        );
        t.setRequirements((list) =>
          list.map((r) => (r.id === storyIds.requirement ? { ...r, status: "Published" } : r)),
        );
        t.addAudit(
          "Challenge approved and published",
          challenge.original,
          challenge.content,
          demoCompanyName,
        );
      }
      if (!t.submissions.some((s) => s.id === storyIds.submission)) {
        t.setSubmissions((list) => [storySubmission, ...list]);
        t.addAudit("Submission received", null, storySubmission, "Lena Fischer");
      }
      t.setRole("Student");
      await navigate({ to: "/submissions" });
    }
    if (step === 3) {
      const challenge = t.challenges.find((c) => c.id === storyIds.challenge);
      const submission = t.submissions.find((s) => s.id === storyIds.submission);
      if (challenge && submission && !submission.ai) {
        const ai = assessmentSchema.parse(
          await t.runAi("assess-submission", assessmentInput(challenge.content, submission)),
        );
        t.setSubmissions((list) =>
          list.map((s) => (s.id === submission.id ? { ...s, ai, status: pendingReviewStatus } : s)),
        );
      }
      t.setRole("Company");
      await navigate({ to: "/review/$id", params: { id: storyIds.submission } });
    }
    if (step === 4) {
      const challenge = t.challenges.find((c) => c.id === storyIds.challenge);
      const submission = t.submissions.find((s) => s.id === storyIds.submission);
      if (challenge && submission?.ai && !submission.human) {
        const human = {
          ...submission.ai,
          results: submission.ai.results.map((r) => ({
            ...r,
            reasoning: "The company agreed with the AI suggestion.",
          })),
        };
        const added = evidenceFromApproval(
          human,
          challenge,
          demoCompanyName,
          new Date().toISOString().slice(0, 10),
        );
        t.setSubmissions((list) =>
          list.map((s) =>
            s.id === submission.id ? { ...s, human, status: "Human validated" } : s,
          ),
        );
        t.setEvidence((list) => [...added, ...list]);
        t.addAudit("Assessment validated", submission.ai, human, demoCompanyName);
        t.addAudit("Evidence added to student profile (private)", null, added, demoCompanyName);
      }
      t.setRole("Student");
      await navigate({ to: "/profile" });
    }
    if (step === 5) {
      t.setLinkedWork((list) =>
        list.map((w) => (w.id === storyIds.sharedWork ? { ...w, visible: true } : w)),
      );
      t.addAudit(
        "Linked work sharing changed",
        { title: "ecg-noise-filter", visible: false },
        { title: "ecg-noise-filter", visible: true },
        "Lena Fischer",
      );
      t.setDemoCompany(initialRequirements[1]!.company);
      t.setRole("Company");
      await navigate({
        to: "/matches",
        search: { requirement: storyIds.matchRequirement, run: true },
      });
    }
  }

  async function go(step: number) {
    setWorking(true);
    try {
      await enter(step);
      t.setDemoStep(step);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Demo step failed. Please retry.");
    } finally {
      setWorking(false);
    }
  }

  async function reset() {
    t.resetDemo();
    t.setDemoStep(null);
    await navigate({ to: "/" });
    toast.success("Demo data reset");
  }

  return { go, reset, working: working || t.busy };
}

export function DemoButton() {
  const t = useTalent();
  const { go, working } = useDemoStory();
  if (!t.demo || t.demoStep !== null) return null;
  return (
    <Button size="sm" aria-label="Demo mode" disabled={working} onClick={() => void go(0)}>
      <Play /> <span className="demo-button-label">Demo mode</span>
    </Button>
  );
}

export function DemoBar() {
  const t = useTalent();
  const { go, reset, working } = useDemoStory();
  if (!t.demo || t.demoStep === null) return null;
  const step = t.demoStep;
  const current = storySteps[step];
  const last = step === storySteps.length - 1;
  return (
    <aside className="demo-bar" aria-label="Demo mode">
      <div className="demo-bar-head">
        <span>
          Step {step + 1} of {storySteps.length}
        </span>
        <button type="button" aria-label="Exit demo mode" onClick={() => t.setDemoStep(null)}>
          <X size={14} />
        </button>
      </div>
      <strong>{current?.title}</strong>
      <p aria-live="polite">{current?.caption}</p>
      <div className="demo-bar-actions">
        <Button variant="ghost" size="sm" disabled={working} onClick={() => void reset()}>
          <RotateCcw /> Reset demo data
        </Button>
        <Button
          size="sm"
          disabled={working}
          onClick={() => (last ? t.setDemoStep(null) : void go(step + 1))}
        >
          {working && <LoaderCircle className="animate-spin" />}
          {last ? "Finish" : "Next"}
        </Button>
      </div>
    </aside>
  );
}
