import { describe, it, expect } from "vitest";
import {
  challengeSchema,
  demoContent,
  assessmentSchema,
  demoAssessment,
  visibleCandidateInput,
  demoCandidates,
  challengeOpen,
  canPublish,
  initialChallenges,
} from "@/lib/talent";
describe("Talent Pool evidence rules", () => {
  it("rejects a challenge estimated above six hours", () => {
    expect(challengeSchema.safeParse({ ...demoContent, estimated_time_hours: 6.1 }).success).toBe(
      false,
    );
    expect(challengeSchema.safeParse({ ...demoContent, estimated_time_hours: 6 }).success).toBe(
      true,
    );
  });
  it("sends only student-visible evidence to matching", () => {
    const student = demoCandidates.find((c) => c.student_id === "lena");
    if (!student) throw new Error("Missing fictional student");
    expect(
      visibleCandidateInput(student).evidence.some((e) => e.skill_id === "communication"),
    ).toBe(false);
    expect(visibleCandidateInput(student).evidence.some((e) => e.skill_id === "python")).toBe(true);
  });
  it("allows only university reviewers to publish", () => {
    expect(canPublish("Company")).toBe(false);
    expect(canPublish("Student")).toBe(false);
    expect(canPublish("Admin")).toBe(false);
    expect(canPublish("University Reviewer")).toBe(true);
  });
  it("closes challenges only after deadline and requires publishing", () => {
    const challenge = initialChallenges[0];
    if (!challenge) throw new Error("Missing challenge");
    expect(challengeOpen(challenge, new Date("2027-01-15T20:00:00Z"))).toBe(true);
    expect(challengeOpen(challenge, new Date("2027-01-16T00:00:00Z"))).toBe(false);
    expect(challengeOpen({ ...challenge, status: "In review" }, new Date("2027-01-01"))).toBe(
      false,
    );
  });
  it("supports not-evaluable evidence instead of overall scores", () => {
    expect(
      assessmentSchema.safeParse({
        ...demoAssessment,
        results: [
          {
            ...demoAssessment.results[0],
            status: "not_evaluable",
            criterion: "Production impact",
            skill_id: "analysis",
            evidence: [],
            confidence: "low",
            reasoning: "No production data.",
          },
        ],
      }).success,
    ).toBe(true);
    expect(
      assessmentSchema.safeParse({
        ...demoAssessment,
        results: [{ ...demoAssessment.results[0], status: "pass" }],
      }).success,
    ).toBe(false);
  });
  it("rejects an overall assessment score", () => {
    expect(assessmentSchema.safeParse({ ...demoAssessment, overall_score: 90 }).success).toBe(
      false,
    );
  });
});
