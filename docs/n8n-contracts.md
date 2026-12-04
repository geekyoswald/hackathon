# n8n webhook contracts

The `aiProxy` server function (`src/lib/ai-proxy.functions.ts`) is the only caller. There is no
Supabase Edge Function. Schemas live in `src/lib/talent.ts`; validation and mocks in
`src/lib/ai-contracts.ts`.

## Transport

- `POST {N8N_BASE_URL}/<endpoint>`, HTTPS only, redirects are not followed
- Headers: `Content-Type: application/json`, `x-api-key: {N8N_SECRET}`
- Timeout: 60 s. Any non-2xx status or invalid body is shown to the user with a Retry button
- Respond with the bare JSON object shown below (no wrapper)
- Every signed-in call, success or error, is logged to `ai_calls`

## Mock mode

Mocks are used when the `MOCK_AI` secret is `true` or `app_settings.mock_ai` is on (a database setting, `app_settings.mock_ai`).
The demo workspace always uses mocks, never calls n8n and does not write to `ai_calls`.
To test n8n, sign in with a real account and switch mock mode off.

## POST /extract-skills

Triggered by: company. A company saves a requirement. `skill_catalog` is the full catalog (30 entries; shortened here). Skills whose `skill_id` is not in the catalog are dropped.

Request

```json
{
  "requirement_id": "20000000-0000-4000-8000-000000000001",
  "title": "Werkstudent · Data analysis",
  "description": "Python, cleaning messy sensor data, explaining findings to non-technical managers.",
  "skill_catalog": [
    {
      "id": "python",
      "name": "Python programming"
    },
    {
      "id": "cleaning",
      "name": "Data cleaning"
    },
    {
      "id": "analysis",
      "name": "Data analysis"
    },
    {
      "id": "visualisation",
      "name": "Data visualisation"
    },
    {
      "id": "communication",
      "name": "Technical communication"
    },
    {
      "id": "git",
      "name": "Version control"
    },
    {
      "id": "research",
      "name": "Research methods"
    },
    {
      "id": "clinical",
      "name": "Clinical data interpretation"
    },
    {
      "id": "privacy",
      "name": "Data protection"
    }
  ]
}
```

Response

```json
{
  "skills": [
    {
      "skill_id": "python",
      "name": "Python programming",
      "level": "intermediate",
      "why": "A reproducible notebook demonstrates practical programming."
    },
    {
      "skill_id": "cleaning",
      "name": "Data cleaning",
      "level": "intermediate",
      "why": "Sensor logs contain missing and duplicate readings."
    },
    {
      "skill_id": "communication",
      "name": "Technical communication",
      "level": "intermediate",
      "why": "Managers need understandable, actionable findings."
    }
  ]
}
```

## POST /generate-challenge

Triggered by: company. `skills` is the output of `/extract-skills`. `challenge_type` is `digital` or `physical`. `feedback` is optional and sent on regeneration. `estimated_time_hours` must be > 0 and <= 6; criterion `weight` is 0–1.

Request

```json
{
  "requirement_id": "20000000-0000-4000-8000-000000000001",
  "title": "Werkstudent · Data analysis",
  "description": "Python, cleaning messy sensor data, explaining findings to non-technical managers.",
  "skills": [
    {
      "skill_id": "python",
      "name": "Python programming",
      "level": "intermediate",
      "why": "A reproducible notebook demonstrates practical programming."
    },
    {
      "skill_id": "cleaning",
      "name": "Data cleaning",
      "level": "intermediate",
      "why": "Sensor logs contain missing and duplicate readings."
    },
    {
      "skill_id": "communication",
      "name": "Technical communication",
      "level": "intermediate",
      "why": "Managers need understandable, actionable findings."
    }
  ],
  "challenge_type": "digital"
}
```

Response

```json
{
  "title": "Practical challenge: Werkstudent · Data analysis",
  "context": "Forklift breakdowns have increased at a Magdeburg warehouse. The sensor logs contain missing readings, gaps and duplicates.",
  "instructions": "Clean the sensor logs, investigate why breakdowns spike across shifts, and explain your findings to non-technical managers. Document your assumptions and avoid unsupported causal claims.",
  "deliverables": [
    "Reproducible Python notebook",
    "One-page manager summary"
  ],
  "estimated_time_hours": 4,
  "evaluation_criteria": [
    {
      "criterion": "Reproducible analysis",
      "skill_id": "python",
      "weight": 0.35,
      "what_good_looks_like": "Clear, runnable Python with documented assumptions."
    },
    {
      "criterion": "Responsible handling of missing data",
      "skill_id": "cleaning",
      "weight": 0.4,
      "what_good_looks_like": "Identify duplicates and justify interpolation without losing shift coverage."
    },
    {
      "criterion": "Clear communication",
      "skill_id": "communication",
      "weight": 0.25,
      "what_good_looks_like": "An accessible summary with actionable recommendations and limitations."
    }
  ]
}
```

## POST /assess-submission

Triggered by: student or company. Return one result per evaluation criterion. A `skill_id` that is not a criterion rejects the whole response. The response is strict: no extra top-level keys (no overall score). `status` is `demonstrated`, `partially_demonstrated`, `not_demonstrated` or `not_evaluable`.

Request

```json
{
  "challenge": {
    "title": "Make sense of messy sensor data",
    "context": "Forklift breakdowns have increased at a Magdeburg warehouse. The sensor logs contain missing readings, gaps and duplicates.",
    "instructions": "Clean the sensor logs, investigate why breakdowns spike across shifts, and explain your findings to non-technical managers. Document your assumptions and avoid unsupported causal claims.",
    "deliverables": [
      "Reproducible Python notebook",
      "One-page manager summary"
    ],
    "estimated_time_hours": 4,
    "evaluation_criteria": [
      {
        "criterion": "Reproducible analysis",
        "skill_id": "python",
        "weight": 0.35,
        "what_good_looks_like": "Clear, runnable Python with documented assumptions."
      },
      {
        "criterion": "Responsible handling of missing data",
        "skill_id": "cleaning",
        "weight": 0.4,
        "what_good_looks_like": "Identify duplicates and justify interpolation without losing shift coverage."
      },
      {
        "criterion": "Clear communication",
        "skill_id": "communication",
        "weight": 0.25,
        "what_good_looks_like": "An accessible summary with actionable recommendations and limitations."
      }
    ]
  },
  "submission": {
    "repo_url": "https://github.com/example/lena-sensor-analysis",
    "file_text": "",
    "summary": "Night-shift breakdowns correlate with longer operating intervals. Interpolation preserves coverage, while duplicate readings were removed. Correlation is not evidence of a causal mechanism.",
    "reflection": {
      "first_try": "I first dropped rows with missing readings and removed duplicate timestamps.",
      "changes_and_why": "I switched from dropping missing rows to interpolation because dropping removed most night-shift data and biased the comparison.",
      "more_time": "I would validate the patterns against maintenance records and test sensitivity to interpolation choices."
    },
    "checkpoint_note": "Compared missing-data rates across shifts before finalising the cleaning method.",
    "supervisor_observations": ""
  }
}
```

Response

```json
{
  "results": [
    {
      "criterion": "Reproducible analysis",
      "skill_id": "python",
      "status": "partially_demonstrated",
      "evidence": [
        "Submission summary: Night-shift breakdowns correlate with longer operating intervals. Interpolation preserves coverage, while duplicate readings were removed. Correlation is not evidence of a causal mechanism."
      ],
      "confidence": "low",
      "reasoning": "Mock suggestion based on supplied narrative only; the company must inspect the actual work."
    },
    {
      "criterion": "Responsible handling of missing data",
      "skill_id": "cleaning",
      "status": "demonstrated",
      "evidence": [
        "Reflection: I switched from dropping missing rows to interpolation because dropping removed most night-shift data and biased the comparison."
      ],
      "confidence": "medium",
      "reasoning": "Mock suggestion based on supplied narrative only; the company must inspect the actual work."
    },
    {
      "criterion": "Clear communication",
      "skill_id": "communication",
      "status": "partially_demonstrated",
      "evidence": [
        "Submission summary: Night-shift breakdowns correlate with longer operating intervals. Interpolation preserves coverage, while duplicate readings were removed. Correlation is not evidence of a causal mechanism."
      ],
      "confidence": "low",
      "reasoning": "Mock suggestion based on supplied narrative only; the company must inspect the actual work."
    }
  ],
  "not_evaluable_notes": [
    "Live production impact cannot be evaluated from this synthetic dataset."
  ]
}
```

## POST /match-candidates

Triggered by: company (for its own requirement). Only shared evidence is sent (two candidates shown). `evidence_level` is `Verified` or `Linked`. `coverage` is `full`, `partial` or `none`. Do not score or rank people; matches for unknown `student_id`s are dropped.

Request

```json
{
  "requirement": {
    "title": "Clinical sensor data analyst",
    "description": "Analyse clinical sensor data with Python and explain outcomes responsibly.",
    "skills": [
      {
        "skill_id": "python",
        "name": "Python programming",
        "level": "intermediate",
        "why": "A reproducible notebook demonstrates practical programming."
      },
      {
        "skill_id": "clinical",
        "name": "Clinical data interpretation",
        "level": "intermediate",
        "why": "Clinical context matters"
      }
    ]
  },
  "domain": "Healthcare",
  "candidates": [
    {
      "student_id": "lena",
      "evidence": [
        {
          "skill_id": "python",
          "level": "Intermediate",
          "domain": "Logistics",
          "date": "2026-11-24",
          "challenge_title": "Make sense of messy sensor data",
          "evidence_level": "Verified"
        },
        {
          "skill_id": "cleaning",
          "level": "Intermediate",
          "domain": "Logistics",
          "date": "2026-11-24",
          "challenge_title": "Make sense of messy sensor data",
          "evidence_level": "Verified"
        }
      ]
    },
    {
      "student_id": "amira",
      "evidence": [
        {
          "skill_id": "clinical",
          "level": "advanced",
          "domain": "Healthcare",
          "date": "2026-11-04",
          "challenge_title": "Wearable sensor interpretation",
          "evidence_level": "Verified"
        },
        {
          "skill_id": "python",
          "level": "intermediate",
          "domain": "Healthcare",
          "date": "2026-11-04",
          "challenge_title": "Wearable sensor interpretation",
          "evidence_level": "Verified"
        }
      ]
    }
  ]
}
```

Response

```json
{
  "matches": [
    {
      "student_id": "lena",
      "coverage": "partial",
      "explanation": "Missing shared evidence for clinical. This is a coverage suggestion, not a judgment of ability.",
      "flags": [
        "Different domain"
      ]
    },
    {
      "student_id": "amira",
      "coverage": "full",
      "explanation": "Shared evidence covers each requested skill. Check the evidence level and domain with the student.",
      "flags": []
    }
  ],
  "missing_skills": []
}
```

## POST /suggest-skills-from-work

Triggered by: student. `type` is `repo`, `paper` or `thesis`; `languages` is optional. `level` is `beginner`, `intermediate` or `advanced`; `evidence` must be non-empty. Unknown `skill_id`s are dropped.

Request

```json
{
  "type": "repo",
  "title": "ecg-noise-filter",
  "description": "Synthetic ECG signal cleaning and contact-noise filtering experiments.",
  "readme_or_abstract": "Compares rolling baselines and signal-quality filters on synthetic ECG recordings.",
  "languages": [
    "Python"
  ],
  "skill_catalog": [
    {
      "id": "python",
      "name": "Python programming"
    },
    {
      "id": "cleaning",
      "name": "Data cleaning"
    },
    {
      "id": "analysis",
      "name": "Data analysis"
    },
    {
      "id": "visualisation",
      "name": "Data visualisation"
    },
    {
      "id": "communication",
      "name": "Technical communication"
    },
    {
      "id": "git",
      "name": "Version control"
    },
    {
      "id": "research",
      "name": "Research methods"
    },
    {
      "id": "clinical",
      "name": "Clinical data interpretation"
    },
    {
      "id": "privacy",
      "name": "Data protection"
    }
  ]
}
```

Response

```json
{
  "suggestions": [
    {
      "skill_id": "python",
      "level": "intermediate",
      "evidence": "ecg-noise-filter uses Python in a reproducible workflow.",
      "confidence": "medium"
    }
  ]
}
```
