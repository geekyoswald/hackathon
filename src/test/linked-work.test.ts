import { describe, expect, it } from "vitest";
import {
  initialLinkedWork,
  linkedWorkEvidence,
  sortCandidateEvidence,
  visibleCandidateInput,
  withoutConnectionWork,
  workSuggestionsSchema,
  type CandidateEvidence,
} from "@/lib/talent";

describe("Linked work evidence", () => {
  it("seeds Lena with two repositories and one DOI paper", () => {
    expect(initialLinkedWork.filter((w) => w.type === "repo").map((w) => w.title)).toEqual([
      "forklift-sensor-analysis",
      "ecg-noise-filter",
    ]);
    expect(initialLinkedWork.filter((w) => w.type === "paper")).toHaveLength(1);
  });

  it("keeps confirmed external work at Linked level", () => {
    const evidence = linkedWorkEvidence(initialLinkedWork);
    expect(evidence.length).toBeGreaterThan(0);
    expect(evidence.every((e) => e.evidence_level === "Linked")).toBe(true);
  });

  it("orders Verified evidence before Linked", () => {
    const evidence: CandidateEvidence[] = [
      {
        skill_id: "git",
        level: "beginner",
        domain: "Research",
        date: "2026-01-01",
        challenge_title: "Repo",
        visible: true,
        evidence_level: "Linked",
      },
      {
        skill_id: "python",
        level: "intermediate",
        domain: "Logistics",
        date: "2026-01-01",
        challenge_title: "Challenge",
        visible: true,
        evidence_level: "Verified",
      },
    ];
    expect(sortCandidateEvidence(evidence).map((e) => e.evidence_level)).toEqual([
      "Verified",
      "Linked",
    ]);
  });

  it("keeps private linked work out of matching", () => {
    const privateWork = initialLinkedWork.find((w) => w.id === "work-ecg");
    if (!privateWork) throw new Error("Missing fictional repository");
    expect(privateWork.visible).toBe(false);
    const candidate = {
      student_id: "lena",
      name: "Lena",
      domain: "Computer science",
      evidence: linkedWorkEvidence([privateWork]),
    };
    expect(visibleCandidateInput(candidate).evidence).toHaveLength(0);
  });

  it("deletes fetched work when its connection is disconnected", () => {
    const remaining = withoutConnectionWork(initialLinkedWork, "demo-github");
    expect(remaining.some((w) => w.type === "repo")).toBe(false);
    expect(remaining.map((w) => w.id)).toEqual(["work-paper"]);
  });

  it("validates the AI suggestion contract", () => {
    expect(
      workSuggestionsSchema.safeParse({
        suggestions: [
          {
            skill_id: "python",
            level: "intermediate",
            evidence: "Notebook inspected.",
            confidence: "medium",
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      workSuggestionsSchema.safeParse({
        suggestions: [
          {
            skill_id: "python",
            level: "expert",
            evidence: "Notebook inspected.",
            confidence: "certain",
          },
        ],
      }).success,
    ).toBe(false);
  });
});
