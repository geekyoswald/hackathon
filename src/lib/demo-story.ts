import {
  companyDomain,
  demoCompanyName,
  initialRequirements,
  type Challenge,
  type ChallengeContent,
  type Requirement,
  type Submission,
} from "./talent";

// Fixed ids and texts for the guided demo, so every step can be replayed safely.
export const storyIds = {
  requirement: "demo-story-requirement",
  challenge: "demo-story-challenge",
  submission: "demo-story-submission",
  matchRequirement: initialRequirements[1]!.id,
  sharedWork: "work-ecg",
};

export const storyRequirement: Requirement = {
  id: storyIds.requirement,
  title: "Werkstudent · Fleet data analysis",
  description:
    "Python, cleaning messy forklift sensor data, explaining findings to non-technical managers.",
  company: demoCompanyName,
  skills: [],
  status: "Draft",
};

export const storyChallenge = (content: ChallengeContent, skills: string[]): Challenge => ({
  id: storyIds.challenge,
  requirement_id: storyIds.requirement,
  title: content.title,
  company: demoCompanyName,
  domain: companyDomain(demoCompanyName),
  description: content.context,
  type: "digital",
  hours: content.estimated_time_hours,
  deadline: "2027-01-29",
  status: "In review",
  skills,
  content,
  original: content,
});

export const storySubmission: Submission = {
  id: storyIds.submission,
  challenge_id: storyIds.challenge,
  student_name: "Lena Fischer",
  summary:
    "Breakdowns cluster on night shifts with long gaps between service checks. I cleaned duplicate readings, interpolated short sensor gaps and summarised the findings for managers. This is a correlation, not a proven cause.",
  repo_url: "https://github.com/example/lena-fleet-analysis",
  reflection: {
    first_try: "I first dropped every row with a missing reading.",
    changes_and_why:
      "I switched to interpolating short gaps because dropping rows removed most of the night-shift data.",
    more_time: "I would check the pattern against maintenance records.",
  },
  checkpoint_note: "Compared missing-data rates per shift before choosing the cleaning method.",
  supervisor_observations: "",
  status: "Submitted",
  ai: null,
  human: null,
};

export const storySteps = [
  {
    title: "Company submits a requirement",
    caption: "ElbeLogistik describes the work it needs. It starts as a draft.",
  },
  {
    title: "AI drafts, company decides",
    caption: "AI extracted skills and drafted a challenge. ElbeLogistik accepts or rejects it.",
  },
  {
    title: "Lena submits",
    caption:
      "Lena hands in a repository and a reflection: she switched from dropping rows to interpolation. Open “View results”.",
  },
  {
    title: "AI assesses, human decides",
    caption:
      "Choose a decision per criterion and approve. Next simulates ElbeLogistik agreeing if you skip it.",
  },
  {
    title: "Lena controls sharing",
    caption: "New skills arrive private. Lena chooses what companies may see.",
  },
  {
    title: "A different domain (stretch)",
    caption:
      "Switched to MedSense: Lena appears with a “Different domain” flag and her shared ECG repository. No ranking.",
  },
];
