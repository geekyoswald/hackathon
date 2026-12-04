import { describe, expect, it } from "vitest";
import {
  companyScope,
  initialChallenges,
  initialEvidence,
  initialLinkedWork,
  initialRequirements,
  initialSubmissions,
  ownedByCompany,
  pendingReviewStatus,
  requirementStage,
} from "@/lib/talent";

describe("Company pipeline status", () => {
  const req = { id: "r1", status: "Draft" };
  it("is Draft with no challenge yet", () => {
    expect(requirementStage(req, [], [])).toBe("Draft");
  });
  it("is In review while its challenge waits for the company", () => {
    expect(
      requirementStage(req, [{ id: "c1", requirement_id: "r1", status: "In review" }], []),
    ).toBe("In review");
  });
  it("is Published once its challenge is published", () => {
    expect(
      requirementStage(req, [{ id: "c1", requirement_id: "r1", status: "Published" }], []),
    ).toBe("Published");
  });
  it("shows Candidates once reviewed work exists for its published challenge", () => {
    const human = { results: [], not_evaluable_notes: [] };
    expect(
      requirementStage(
        req,
        [{ id: "c1", requirement_id: "r1", status: "Published" }],
        [{ challenge_id: "c1", human }],
      ),
    ).toBe("Candidates");
  });
});

describe("Company data scope", () => {
  it("shows a demo company only its own requirements", () => {
    const scope = { demo: true, demoCompany: "ElbeLogistik GmbH" };
    const own = initialRequirements.filter((r) => ownedByCompany(r, scope));
    expect(own.map((r) => r.company)).toEqual(["ElbeLogistik GmbH", "ElbeLogistik GmbH"]);
  });
  it("shows a signed-in company only rows it owns", () => {
    const scope = { demo: false, userId: "u1", demoCompany: "ElbeLogistik GmbH" };
    expect(ownedByCompany({ company: "ElbeLogistik GmbH", owner_id: "u2" }, scope)).toBe(false);
    expect(ownedByCompany({ company: "Any", owner_id: "u1" }, scope)).toBe(true);
  });
});

describe("Demo data", () => {
  it("keeps the MedSense requirement and challenge in the same status", () => {
    const r = initialRequirements.find((v) => v.company === "MedSense Magdeburg");
    const c = initialChallenges.find((v) => v.requirement_id === r?.id);
    expect(r?.status).toBe(c?.status);
  });
  it("seeds one submission awaiting review", () => {
    expect(
      initialSubmissions.filter((s) => s.status === pendingReviewStatus && !s.human),
    ).toHaveLength(1);
  });
});

describe("Company isolation", () => {
  it("hides other companies' rows and unshared student data", () => {
    const view = companyScope(
      {
        challenges: initialChallenges,
        requirements: initialRequirements,
        submissions: initialSubmissions,
        evidence: initialEvidence,
        linkedWork: initialLinkedWork,
        audit: [{ actor: "MedSense Magdeburg" }, { actor: "ElbeLogistik GmbH" }],
      },
      { demo: true, demoCompany: "ElbeLogistik GmbH" },
    );
    expect(view.challenges.map((c) => c.company)).toEqual([
      "ElbeLogistik GmbH",
      "ElbeLogistik GmbH",
    ]);
    expect(view.submissions.map((s) => s.id)).toEqual([
      "lena-submission",
      "lena-pending-submission",
    ]);
    expect(view.evidence.every((e) => e.visible)).toBe(true);
    expect(view.linkedWork.every((w) => w.visible)).toBe(true);
    expect(view.audit).toEqual([{ actor: "ElbeLogistik GmbH" }]);
  });
});
