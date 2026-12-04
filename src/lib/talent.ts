import { z } from "zod";
export const levelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export const statusSchema = z.enum([
  "demonstrated",
  "partially_demonstrated",
  "not_demonstrated",
  "not_evaluable",
]);
export const extractedSchema = z.object({
  skills: z.array(
    z.object({ skill_id: z.string(), name: z.string(), level: levelSchema, why: z.string() }),
  ),
});
export const challengeSchema = z.object({
  title: z.string().min(1),
  context: z.string(),
  instructions: z.string(),
  deliverables: z.array(z.string()).min(1),
  estimated_time_hours: z.number().positive().max(6),
  evaluation_criteria: z
    .array(
      z.object({
        criterion: z.string(),
        skill_id: z.string(),
        weight: z.number().min(0).max(1),
        what_good_looks_like: z.string(),
      }),
    )
    .min(1),
});
export const assessmentSchema = z
  .object({
    results: z.array(
      z.object({
        criterion: z.string(),
        skill_id: z.string(),
        status: statusSchema,
        evidence: z.array(z.string()),
        confidence: z.enum(["low", "medium", "high"]),
        reasoning: z.string(),
      }),
    ),
    not_evaluable_notes: z.array(z.string()),
  })
  .strict();
export const matchesSchema = z.object({
  matches: z.array(
    z.object({
      student_id: z.string(),
      coverage: z.enum(["full", "partial", "none"]),
      explanation: z.string(),
      flags: z.array(z.string()),
    }),
  ),
  missing_skills: z.array(z.string()),
});
export const workSuggestionsSchema = z.object({
  suggestions: z.array(
    z.object({
      skill_id: z.string(),
      level: levelSchema,
      evidence: z.string().min(1),
      confidence: z.enum(["low", "medium", "high"]),
    }),
  ),
});
export type Assessment = z.infer<typeof assessmentSchema>;
export type ChallengeContent = z.infer<typeof challengeSchema>;
export type MatchResult = z.infer<typeof matchesSchema>;
export type Role = "Student" | "Company" | "University Reviewer" | "Admin";
export type Challenge = {
  id: string;
  title: string;
  company: string;
  domain: string;
  description: string;
  type: "digital" | "physical";
  hours: number;
  deadline: string;
  status: "Draft" | "In review" | "Published" | "Rejected";
  requirement_id?: string;
  owner_id?: string;
  skills: string[];
  content: ChallengeContent;
  original: ChallengeContent | null;
};
export type Evidence = {
  id: string;
  student_id?: string;
  skill_id: string;
  name: string;
  level: string;
  domain: string;
  date: string;
  challenge_title: string;
  visible: boolean;
  status: string;
  reviewer?: string;
};
export type EvidenceLevel = "Verified" | "Reviewed" | "Linked";
export type WorkSuggestion = {
  id: string;
  skill_id: string;
  level: "beginner" | "intermediate" | "advanced";
  evidence: string;
  confidence: "low" | "medium" | "high";
  status: "suggested" | "confirmed" | "reviewed";
  reviewer_name?: string;
};
export type LinkedWork = {
  id: string;
  student_id?: string;
  connection_id?: string;
  type: "repo" | "paper" | "thesis" | "link";
  external_id: string;
  title: string;
  description: string;
  url: string;
  visible: boolean;
  review_status: "none" | "requested" | "reviewed";
  reviewer_name?: string;
  created_at: string;
  metadata: {
    authors?: string[];
    year?: number;
    venue?: string;
    abstract?: string;
    readme?: string;
    languages?: string[];
    stars?: number;
    last_commit?: string;
    supervisor?: string;
    university_repository?: string;
    file_path?: string;
    file_name?: string;
    domain?: string;
  };
  suggestions: WorkSuggestion[];
};
export type LinkedConnection = {
  id: string;
  provider: "github" | "orcid";
  account_label: string;
};
export type CandidateEvidence = {
  skill_id: string;
  level: string;
  domain: string;
  date: string;
  challenge_title: string;
  visible: boolean;
  evidence_level?: EvidenceLevel;
};
export type Candidate = {
  student_id: string;
  name: string;
  domain: string;
  evidence: CandidateEvidence[];
};
export type Submission = {
  id: string;
  challenge_id: string;
  student_name: string;
  summary: string;
  repo_url: string;
  file_path?: string;
  reflection: { first_try: string; changes_and_why: string; more_time: string };
  checkpoint_note: string;
  supervisor_observations: string;
  status: string;
  ai: Assessment | null;
  human: Assessment | null;
};
export type Requirement = {
  id: string;
  title: string;
  description: string;
  company: string;
  skills: z.infer<typeof extractedSchema>["skills"];
  status: string;
  owner_id?: string;
};
export type Audit = {
  id: string;
  action: string;
  actor: string;
  date: string;
  original: unknown;
  edited: unknown;
};
export type AiCall = {
  id: string;
  endpoint: string;
  input: unknown;
  output: unknown;
  status: string;
  duration: number;
  date: string;
};
export const catalog = [
  "Python programming",
  "Data cleaning",
  "Data analysis",
  "Data visualisation",
  "Technical communication",
  "Statistical analysis",
  "SQL",
  "Pandas",
  "Machine learning",
  "Version control",
  "Spreadsheet analysis",
  "Research methods",
  "Clinical data interpretation",
  "Data protection",
  "Software testing",
  "JavaScript programming",
  "React development",
  "User experience design",
  "Computer-aided design",
  "Electronics",
  "Embedded systems",
  "Sensor technology",
  "Project management",
  "Team collaboration",
  "Problem solving",
  "Scientific writing",
  "Presentation skills",
  "Laboratory techniques",
  "Quality assurance",
  "Research ethics",
].map((name, i) => ({
  id:
    [
      "python",
      "cleaning",
      "analysis",
      "visualisation",
      "communication",
      "statistics",
      "sql",
      "pandas",
      "ml",
      "git",
      "excel",
      "research",
      "clinical",
      "privacy",
      "testing",
      "javascript",
      "react",
      "design",
      "cad",
      "electronics",
      "embedded",
      "sensors",
      "management",
      "teamwork",
      "problem",
      "writing",
      "presentation",
      "lab",
      "quality",
      "ethics",
    ][i] ?? name,
  name,
}));
export const demoSkills = extractedSchema.parse({
  skills: [
    {
      skill_id: "python",
      name: "Python programming",
      level: "intermediate",
      why: "A reproducible notebook demonstrates practical programming.",
    },
    {
      skill_id: "cleaning",
      name: "Data cleaning",
      level: "intermediate",
      why: "Sensor logs contain missing and duplicate readings.",
    },
    {
      skill_id: "communication",
      name: "Technical communication",
      level: "intermediate",
      why: "Managers need understandable, actionable findings.",
    },
  ],
}).skills;
export const demoContent: ChallengeContent = {
  title: "Make sense of messy sensor data",
  context:
    "Forklift breakdowns have increased at a Magdeburg warehouse. The sensor logs contain missing readings, gaps and duplicates.",
  instructions:
    "Clean the sensor logs, investigate why breakdowns spike across shifts, and explain your findings to non-technical managers. Document your assumptions and avoid unsupported causal claims.",
  deliverables: ["Reproducible Python notebook", "One-page manager summary"],
  estimated_time_hours: 4,
  evaluation_criteria: [
    {
      criterion: "Reproducible analysis",
      skill_id: "python",
      weight: 0.35,
      what_good_looks_like: "Clear, runnable Python with documented assumptions.",
    },
    {
      criterion: "Responsible handling of missing data",
      skill_id: "cleaning",
      weight: 0.4,
      what_good_looks_like:
        "Identify duplicates and justify interpolation without losing shift coverage.",
    },
    {
      criterion: "Clear communication",
      skill_id: "communication",
      weight: 0.25,
      what_good_looks_like:
        "An accessible summary with actionable recommendations and limitations.",
    },
  ],
};
export const demoAssessment: Assessment = {
  results: demoContent.evaluation_criteria.map((c) => ({
    criterion: c.criterion,
    skill_id: c.skill_id,
    status: c.skill_id === "communication" ? "partially_demonstrated" : "demonstrated",
    evidence: [
      c.skill_id === "cleaning"
        ? "Reflection explains switching from dropping missing rows to interpolation to preserve night-shift data."
        : c.skill_id === "python"
          ? "Reproducible notebook documents the analysis pipeline."
          : "Manager summary identifies shift-level patterns; uncertainty could be clearer.",
    ],
    confidence: "medium",
    reasoning: c.what_good_looks_like,
  })),
  not_evaluable_notes: ["Live production impact cannot be evaluated from this synthetic dataset."],
};
export const initialChallenges: Challenge[] = [
  {
    id: "30000000-0000-4000-8000-000000000001",
    title: demoContent.title,
    company: "ElbeLogistik GmbH",
    domain: "Logistics",
    description:
      "Turn imperfect forklift sensor logs into clear, actionable insights. Find out why breakdowns spike.",
    type: "digital",
    hours: 4,
    deadline: "2027-01-15",
    status: "Published",
    requirement_id: "20000000-0000-4000-8000-000000000001",
    skills: ["python", "cleaning", "communication"],
    content: demoContent,
    original: demoContent,
  },
  {
    id: "30000000-0000-4000-8000-000000000002",
    title: "From signals to better patient insights",
    company: "MedSense Magdeburg",
    domain: "Healthcare",
    description: "Explore clinical sensor readings and communicate patterns with care.",
    type: "digital",
    hours: 5,
    deadline: "2027-01-22",
    status: "Published",
    requirement_id: "20000000-0000-4000-8000-000000000002",
    skills: ["python", "clinical", "privacy"],
    content: {
      ...demoContent,
      title: "From signals to better patient insights",
      context: "A medical technology team is exploring synthetic wearable sensor data.",
      instructions:
        "Identify anomalies, document data quality, and explain the limits of your clinical interpretation.",
      deliverables: ["Analysis notebook", "Clinical interpretation note"],
      estimated_time_hours: 5,
      evaluation_criteria: [
        {
          criterion: "Signal analysis in Python",
          skill_id: "python",
          weight: 0.35,
          what_good_looks_like: "Reproducible anomaly detection on the synthetic readings.",
        },
        {
          criterion: "Clinical interpretation",
          skill_id: "clinical",
          weight: 0.4,
          what_good_looks_like: "Explain limitations without making clinical claims.",
        },
        {
          criterion: "Privacy-aware handling",
          skill_id: "privacy",
          weight: 0.25,
          what_good_looks_like: "Treat readings as sensitive and document data minimisation.",
        },
      ],
    },
    original: null,
  },
];
export const initialRequirements: Requirement[] = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    title: "Werkstudent · Data analysis",
    description:
      "Python, cleaning messy sensor data, explaining findings to non-technical managers.",
    company: "ElbeLogistik GmbH",
    skills: demoSkills,
    status: "Published",
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    title: "Clinical sensor data analyst",
    description: "Analyse clinical sensor data with Python and explain outcomes responsibly.",
    company: "MedSense Magdeburg",
    skills: [
      demoSkills[0] ?? {
        skill_id: "python",
        name: "Python programming",
        level: "intermediate",
        why: "Analyse signals",
      },
      {
        skill_id: "clinical",
        name: "Clinical data interpretation",
        level: "intermediate",
        why: "Clinical context matters",
      },
    ],
    status: "Published",
  },
];
export const initialEvidence: Evidence[] = [
  ...demoSkills.map((s, i) => ({
    id: `e${i}`,
    skill_id: s.skill_id,
    name: s.name,
    level: "Intermediate",
    domain: "Logistics",
    date: "2026-11-24",
    challenge_title: demoContent.title,
    visible: i !== 2,
    reviewer: "Dr. Anna Weber",
    status: i === 2 ? "partially_demonstrated" : "demonstrated",
  })),
  {
    id: "e3",
    skill_id: "visualisation",
    name: "Data visualisation",
    level: "Intermediate",
    domain: "Research",
    date: "2026-10-19",
    challenge_title: "Visualising campus energy use",
    reviewer: "Dr. Anna Weber",
    visible: true,
    status: "demonstrated",
  },
];
export const initialConnections: LinkedConnection[] = [
  { id: "demo-github", provider: "github", account_label: "lena-fischer" },
];
export const initialLinkedWork: LinkedWork[] = [
  {
    id: "work-forklift",
    student_id: "lena",
    connection_id: "demo-github",
    type: "repo",
    external_id: "lena-fischer/forklift-sensor-analysis",
    title: "forklift-sensor-analysis",
    description: "Reproducible notebooks for exploring forklift sensor gaps and shift patterns.",
    url: "https://github.com/lena-fischer/forklift-sensor-analysis",
    visible: true,
    review_status: "none",
    created_at: "2026-11-28",
    metadata: {
      languages: ["Python", "Jupyter Notebook"],
      stars: 4,
      last_commit: "2026-11-27",
      readme:
        "Sensor analysis with pandas, documented cleaning decisions, and reproducible notebooks.",
      domain: "Logistics",
    },
    suggestions: [
      {
        id: "suggestion-git",
        skill_id: "git",
        level: "intermediate",
        evidence: "Commit history separates data cleaning from exploratory analysis.",
        confidence: "medium",
        status: "suggested",
      },
    ],
  },
  {
    id: "work-ecg",
    student_id: "lena",
    connection_id: "demo-github",
    type: "repo",
    external_id: "lena-fischer/ecg-noise-filter",
    title: "ecg-noise-filter",
    description: "Synthetic ECG signal cleaning and contact-noise filtering experiments.",
    url: "https://github.com/lena-fischer/ecg-noise-filter",
    visible: false,
    review_status: "requested",
    created_at: "2026-11-25",
    metadata: {
      languages: ["Python"],
      stars: 2,
      last_commit: "2026-11-24",
      readme: "Compares rolling baselines and signal-quality filters on synthetic ECG recordings.",
      domain: "Healthcare",
    },
    suggestions: [
      {
        id: "suggestion-cleaning",
        skill_id: "cleaning",
        level: "intermediate",
        evidence: "README and notebooks compare noise-filtering choices on synthetic signals.",
        confidence: "medium",
        status: "confirmed",
      },
    ],
  },
  {
    id: "work-paper",
    student_id: "lena",
    type: "paper",
    external_id: "10.1007/s10916-026-2048-2",
    title: "Responsible anomaly detection in synthetic wearable signals",
    description: "A fictional methods paper on careful interpretation of wearable sensor data.",
    url: "https://doi.org/10.1007/s10916-026-2048-2",
    visible: true,
    review_status: "reviewed",
    reviewer_name: "Dr. Anna Weber",
    created_at: "2026-10-12",
    metadata: {
      authors: ["Lena Fischer", "Jonas Richter"],
      year: 2026,
      venue: "Journal of Medical Systems (fictional demo)",
      abstract:
        "We compare anomaly-detection methods using synthetic wearable signals and document uncertainty.",
      domain: "Healthcare",
    },
    suggestions: [
      {
        id: "suggestion-research",
        skill_id: "research",
        level: "intermediate",
        evidence: "The paper describes a reproducible comparison and explicit study limitations.",
        confidence: "high",
        status: "reviewed",
        reviewer_name: "Dr. Anna Weber",
      },
    ],
  },
];
export const withoutConnectionWork = (works: LinkedWork[], connectionId: string) =>
  works.filter((work) => work.connection_id !== connectionId);
export const canRequestWorkReview = (work: LinkedWork) =>
  work.review_status === "none" && work.suggestions.some((s) => s.status === "confirmed");
export const linkedWorkEvidence = (works: LinkedWork[]): CandidateEvidence[] =>
  works.flatMap((work) =>
    work.suggestions
      .filter((s) => s.status === "confirmed" || s.status === "reviewed")
      .map((s) => ({
        skill_id: s.skill_id,
        level: s.level,
        domain: work.metadata.domain ?? "External work",
        date: work.created_at.slice(0, 10),
        challenge_title: work.title,
        visible: work.visible,
        evidence_level: (s.status === "reviewed" ? "Reviewed" : "Linked") as EvidenceLevel,
      })),
  );
const evidenceLevelOrder: Record<EvidenceLevel, number> = { Verified: 0, Reviewed: 1, Linked: 2 };
export const sortCandidateEvidence = <T extends Pick<CandidateEvidence, "evidence_level">>(
  items: T[],
) =>
  [...items].sort(
    (a, b) =>
      evidenceLevelOrder[a.evidence_level ?? "Verified"] -
      evidenceLevelOrder[b.evidence_level ?? "Verified"],
  );
export const initialSubmissions: Submission[] = [
  {
    id: "lena-submission",
    challenge_id: initialChallenges[0]?.id ?? "",
    student_name: "Lena Fischer",
    summary:
      "Night-shift breakdowns correlate with longer operating intervals. Interpolation preserves coverage, while duplicate readings were removed. Correlation is not evidence of a causal mechanism.",
    repo_url: "https://github.com/example/lena-sensor-analysis",
    reflection: {
      first_try: "I first dropped rows with missing readings and removed duplicate timestamps.",
      changes_and_why:
        "I switched from dropping missing rows to interpolation because dropping removed most night-shift data and biased the comparison.",
      more_time:
        "I would validate the patterns against maintenance records and test sensitivity to interpolation choices.",
    },
    checkpoint_note:
      "Compared missing-data rates across shifts before finalising the cleaning method.",
    supervisor_observations: "",
    status: "Human validated",
    ai: demoAssessment,
    human: {
      ...demoAssessment,
      results: demoAssessment.results.map((r) => ({
        ...r,
        confidence: "high",
        reasoning: r.reasoning + " Reviewed by Dr. Anna Weber.",
      })),
    },
  },
];
export const pendingReviewStatus = "AI assessed – awaiting review";
initialSubmissions.push({
  id: "lena-medsense-submission",
  challenge_id: initialChallenges[1]?.id ?? "",
  student_name: "Lena Fischer",
  summary:
    "Flagged 14 anomalous heart-rate windows in the synthetic wearable data. Most coincide with sensor contact loss rather than physiological change; I describe them as data-quality events, not clinical findings.",
  repo_url: "https://github.com/example/lena-wearable-signals",
  reflection: {
    first_try: "I used a fixed threshold on heart rate to flag anomalies.",
    changes_and_why:
      "I switched to a rolling z-score combined with the contact-quality channel, because the fixed threshold flagged normal exercise peaks.",
    more_time:
      "I would ask a clinician to review the flagged windows and test the method on a second synthetic cohort.",
  },
  checkpoint_note: "Checked with the challenge contact that contact-quality readings may be used.",
  supervisor_observations: "",
  status: pendingReviewStatus,
  ai: {
    results: [
      {
        criterion: "Signal analysis in Python",
        skill_id: "python",
        status: "demonstrated",
        evidence: [
          "Notebook computes a rolling z-score and documents window size and thresholds.",
          "Repository README explains how to rerun the analysis.",
        ],
        confidence: "high",
        reasoning: "Reproducible anomaly detection on the synthetic readings.",
      },
      {
        criterion: "Clinical interpretation",
        skill_id: "clinical",
        status: "partially_demonstrated",
        evidence: [
          "Summary separates data-quality events from physiological change.",
          "No discussion of how a clinician would validate the flagged windows.",
        ],
        confidence: "medium",
        reasoning:
          "Limitations are named, but clinical validation is only mentioned under 'more time'.",
      },
      {
        criterion: "Privacy-aware handling",
        skill_id: "privacy",
        status: "not_evaluable",
        evidence: ["The submission does not describe how readings were stored or minimised."],
        confidence: "low",
        reasoning: "Not enough information in the submission to judge privacy handling.",
      },
    ],
    not_evaluable_notes: ["Real patient impact cannot be evaluated from synthetic data."],
  },
  human: null,
});
export type RequirementStage = "Draft" | "In review" | "Published" | "Candidates";
export const requirementStages: RequirementStage[] = [
  "Draft",
  "In review",
  "Published",
  "Candidates",
];
/** Where a requirement sits in the company pipeline, derived from its challenge and reviewed work. */
export function requirementStage(
  requirement: Pick<Requirement, "id" | "status">,
  challenges: Pick<Challenge, "id" | "requirement_id" | "status">[],
  submissions: Pick<Submission, "challenge_id" | "human">[],
): RequirementStage {
  const linked = challenges.filter((c) => c.requirement_id === requirement.id);
  const published = linked.filter((c) => c.status === "Published");
  if (published.some((c) => submissions.some((s) => s.challenge_id === c.id && s.human)))
    return "Candidates";
  if (published.length || requirement.status === "Published") return "Published";
  if (linked.some((c) => c.status === "In review")) return "In review";
  return "Draft";
}
/** Companies only ever see their own requirements and challenges. */
export function ownedByCompany(
  item: { company: string; owner_id?: string },
  scope: { demo: boolean; userId?: string | undefined; demoCompany: string },
) {
  return scope.demo
    ? item.company === scope.demoCompany
    : !!scope.userId && item.owner_id === scope.userId;
}
/** Competencies a human decision adds to the profile: always private until the student shares. */
export const evidenceFromApproval = (
  assessment: Assessment,
  challenge: Pick<Challenge, "title" | "domain">,
  reviewer: string,
  date: string,
): Evidence[] =>
  assessment.results
    .filter((r) => r.status === "demonstrated" || r.status === "partially_demonstrated")
    .map((r) => ({
      id: `evidence-${challenge.title}-${r.skill_id}`,
      skill_id: r.skill_id,
      name: catalog.find((s) => s.id === r.skill_id)?.name ?? r.skill_id,
      level: "Intermediate",
      domain: challenge.domain,
      date,
      challenge_title: challenge.title,
      visible: false,
      status: r.status,
      reviewer,
    }));
export const demoCompanyName = "ElbeLogistik GmbH";
export const companyDomain = (company: string) =>
  company.includes("MedSense") ? "Healthcare" : "Logistics";
/** Everything a company screen may read: own rows, and student data only once shared. */
export function companyScope<
  C extends { id: string; company: string; owner_id?: string },
  R extends { company: string; owner_id?: string },
  S extends { challenge_id: string },
  E extends { visible: boolean },
  W extends { visible: boolean },
  A extends { actor: string },
>(
  data: {
    challenges: C[];
    requirements: R[];
    submissions: S[];
    evidence: E[];
    linkedWork: W[];
    audit: A[];
  },
  scope: { demo: boolean; userId?: string | undefined; demoCompany: string },
) {
  const challenges = data.challenges.filter((c) => ownedByCompany(c, scope));
  const own = new Set(challenges.map((c) => c.id));
  return {
    challenges,
    requirements: data.requirements.filter((r) => ownedByCompany(r, scope)),
    submissions: data.submissions.filter((s) => own.has(s.challenge_id)),
    evidence: data.evidence.filter((e) => e.visible),
    linkedWork: data.linkedWork.filter((w) => w.visible),
    audit: data.audit.filter((a) => a.actor === (scope.demo ? scope.demoCompany : "You")),
  };
}
export const demoCandidates: Candidate[] = [
  {
    student_id: "lena",
    name: "Lena Fischer",
    domain: "Computer science",
    evidence: initialEvidence.map((e) => ({
      skill_id: e.skill_id,
      level: e.level,
      domain: e.domain,
      date: e.date,
      challenge_title: e.challenge_title,
      visible: e.visible,
    })),
  },
  {
    student_id: "jonas",
    name: "Jonas Richter",
    domain: "Data & knowledge engineering",
    evidence: [
      {
        skill_id: "python",
        level: "intermediate",
        domain: "Healthcare",
        date: "2025-09-12",
        challenge_title: "Clinical signal analysis",
        visible: true,
      },
      {
        skill_id: "cleaning",
        level: "intermediate",
        domain: "Healthcare",
        date: "2025-09-12",
        challenge_title: "Clinical signal analysis",
        visible: true,
      },
    ],
  },
  {
    student_id: "amira",
    name: "Amira Hassan",
    domain: "Medical systems engineering",
    evidence: [
      {
        skill_id: "clinical",
        level: "advanced",
        domain: "Healthcare",
        date: "2026-11-04",
        challenge_title: "Wearable sensor interpretation",
        visible: true,
      },
      {
        skill_id: "python",
        level: "intermediate",
        domain: "Healthcare",
        date: "2026-11-04",
        challenge_title: "Wearable sensor interpretation",
        visible: true,
      },
    ],
  },
  {
    student_id: "max",
    name: "Max Schneider",
    domain: "Mechanical engineering",
    evidence: [
      {
        skill_id: "cad",
        level: "intermediate",
        domain: "Engineering",
        date: "2026-10-20",
        challenge_title: "Prototype a sensor mount",
        visible: true,
      },
    ],
  },
  {
    student_id: "sofia",
    name: "Sofia Klein",
    domain: "Business informatics",
    evidence: [
      {
        skill_id: "communication",
        level: "intermediate",
        domain: "Logistics",
        date: "2026-11-01",
        challenge_title: "Warehouse manager briefing",
        visible: true,
      },
    ],
  },
];
export const visibleCandidateInput = (c: Candidate) => ({
  student_id: c.student_id,
  evidence: c.evidence
    .filter((e) => e.visible)
    .map(({ visible, ...rest }) => ({
      ...rest,
      evidence_level: rest.evidence_level ?? "Verified",
    })),
});
export const challengeOpen = (c: Pick<Challenge, "status" | "deadline">, now = new Date()) =>
  c.status === "Published" && new Date(c.deadline + "T23:59:59Z") > now;
export const canPublish = (role: Role) => role === "University Reviewer";
export const meta = (title: string, description: string) => ({
  meta: [
    { title: `${title} · OVGU Talent Pool` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · OVGU Talent Pool` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
