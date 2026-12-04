import { describe, expect, it } from "vitest";
import { assessmentInput, mock, validateOutput } from "@/lib/ai-contracts";
import {
  catalog,
  demoCandidates,
  demoContent,
  initialRequirements,
  initialSubmissions,
  visibleCandidateInput,
} from "@/lib/talent";

const medsense = initialRequirements[1]!;
const matchInput = {
  requirement: { title: medsense.title, description: "", skills: medsense.skills },
  domain: "Healthcare",
  candidates: demoCandidates.map(visibleCandidateInput),
};

describe("n8n contracts", () => {
  it("returns mock responses that pass validation for every endpoint", () => {
    const cases = {
      "extract-skills": { title: "t", description: "d", skill_catalog: catalog },
      "generate-challenge": { title: "t", description: "d" },
      "assess-submission": assessmentInput(demoContent, initialSubmissions[0]!),
      "match-candidates": matchInput,
      "suggest-skills-from-work": {
        type: "repo",
        title: "ecg-noise-filter",
        description: "Synthetic ECG",
        readme_or_abstract: "",
        skill_catalog: catalog,
      },
    } as const;
    for (const [endpoint, input] of Object.entries(cases)) {
      const name = endpoint as keyof typeof cases;
      expect(() => validateOutput(name, mock(name, input), input)).not.toThrow();
    }
  });

  it("drops skills and students that were never sent", () => {
    expect(
      validateOutput(
        "suggest-skills-from-work",
        {
          suggestions: [
            { skill_id: "invented", level: "beginner", evidence: "x", confidence: "low" },
          ],
        },
        { skill_catalog: catalog },
      ),
    ).toEqual({ suggestions: [] });
    expect(
      validateOutput(
        "match-candidates",
        {
          matches: [{ student_id: "ghost", coverage: "full", explanation: "x", flags: [] }],
          missing_skills: [],
        },
        matchInput,
      ),
    ).toEqual({ matches: [], missing_skills: [] });
  });

  it("flags a candidate without verified evidence in the requirement's domain", () => {
    const result = mock("match-candidates", matchInput) as {
      matches: { student_id: string; flags: string[] }[];
    };
    const flags = (id: string) => result.matches.find((m) => m.student_id === id)?.flags;
    expect(flags("lena")).toContain("Different domain");
    expect(flags("amira")).not.toContain("Different domain");
  });
});
