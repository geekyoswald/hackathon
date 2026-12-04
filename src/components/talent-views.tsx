import { useState, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  BookOpen,
  Check,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Compass,
  Files,
  Eye,
  EyeOff,
  Clock,
  CalendarDays,
  Code2,
  Building2,
  Sparkles,
  Plus,
  Search,
  ArrowUp,
  LockKeyhole,
  CheckCheck,
  Download,
  Upload,
  ArrowLeft,
  RefreshCw,
  GitBranch,
  SlidersHorizontal,
  UsersRound,
  BriefcaseBusiness,
  ScrollText,
  Info,
  Settings,
  ExternalLink,
  LoaderCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { useTalent } from "./talent-provider";
import { TalentLayout } from "./talent-layout";
import {
  catalog,
  initialChallenges,
  demoCandidates,
  demoSkills,
  demoContent,
  visibleCandidateInput,
  challengeOpen,
  canPublish,
  assessmentSchema,
  extractedSchema,
  challengeSchema,
  matchesSchema,
  type Challenge,
  type Evidence,
  type Assessment,
  requirementStage,
  requirementStages,
  demoCompanyName,
  companyDomain,
  type MatchResult,
  type Submission,
  linkedWorkEvidence,
  sortCandidateEvidence,
  type Candidate,
  type EvidenceLevel,
  evidenceFromApproval,
  pendingReviewStatus,
} from "@/lib/talent";
import { submitWork, validateSubmission } from "@/lib/talent.functions";
import { assessmentInput } from "@/lib/ai-contracts";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { EvidenceBadge } from "@/components/evidence-badge";
import { LinkedWorkSection, useSetWorkSharing } from "@/components/linked-work";
export function Heading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function Badge({ children, status }: { children: ReactNode; status?: string }) {
  const success = ["Published", "Human validated", "demonstrated", "full", "success"].includes(
    status ?? "",
  );
  const warning = [
    "In review",
    "Submitted",
    "AI assessed",
    pendingReviewStatus,
    "partially_demonstrated",
    "partial",
  ].includes(status ?? "");
  return (
    <span className={`badge ${success ? "success" : warning ? "warning" : ""}`}>
      {success && <Check size={10} />} {children}
    </span>
  );
}
export function AiLabel() {
  return (
    <div className="ai-note">
      <Sparkles />
      AI-generated <span>· human-reviewed</span>
    </div>
  );
}
export function AiWhy({ value }: { value: unknown }) {
  return (
    <>
      <AiLabel />
      <details className="why">
        <summary>Why?</summary>
        {typeof value === "string" ? <p>{value}</p> : <pre>{JSON.stringify(value, null, 2)}</pre>}
      </details>
    </>
  );
}
const skillName = (id: string) => catalog.find((s) => s.id === id)?.name ?? id;
const shortSkill = (id: string) =>
  id === "python"
    ? "Python"
    : id === "communication"
      ? "Communication"
      : id === "clinical"
        ? "Clinical data"
        : skillName(id);
const dateLabel = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export function ChallengeCard({
  challenge,
  featured = false,
}: {
  challenge: Challenge;
  featured?: boolean;
}) {
  return (
    <article className={`challenge-card ${featured ? "featured" : ""}`}>
      <div className="challenge-card-body">
        <div className="company-line">
          <span className="company-logo">
            {challenge.company === "ElbeLogistik GmbH" ? "EL" : "MS"}
          </span>
          {challenge.company}
          <Badge status={challenge.status}>
            {challenge.status === "Published" ? "Open challenge" : challenge.status}
          </Badge>
        </div>
        <h3>{challenge.title}</h3>
        <p>{challenge.description}</p>
        <div className="skill-tags">
          {challenge.skills.slice(0, 3).map((s) => (
            <span key={s} className="skill-tag">
              {shortSkill(s)}
            </span>
          ))}
        </div>
        <div className="challenge-meta">
          <span>
            <Clock />
            {challenge.hours} hours
          </span>
          <span>
            <CalendarDays />
            Due {dateLabel(challenge.deadline).replace(" 2027", "")}
          </span>
          <span>
            <Code2 />
            {challenge.type === "digital" ? "Digital" : "On campus"}
          </span>
        </div>
      </div>
      <div className="challenge-card-footer">
        <span className="flex items-center gap-1">
          <ShieldCheck size={12} />
          University-approved
        </span>
        <Link to="/challenges/$id" params={{ id: challenge.id }} className="card-link">
          View challenge <ArrowRight />
        </Link>
      </div>
    </article>
  );
}
function CompetencyTable({ consent = false }: { consent?: boolean }) {
  const t = useTalent();
  const setSharing = useSetSharing();
  return (
    <>
      <div className="table-frame">
        <table className="competency-table">
          <thead>
            <tr>
              <th>Competency</th>
              <th>Level</th>
              <th>Domain</th>
              <th>{consent ? "Visible to companies" : "Visibility"}</th>
            </tr>
          </thead>
          <tbody>
            {t.evidence.map((e) => (
              <tr key={e.id}>
                <td>
                  <div className="skill-cell">
                    <Code2 />
                    <div>
                      <strong>{e.name}</strong>
                      <EvidenceBadge level="Verified" />
                      <small>
                        <ShieldCheck />
                        Reviewed by human · {dateLabel(e.date)}
                      </small>
                    </div>
                  </div>
                  <details className="why">
                    <summary>Source challenge</summary>
                    <p>{e.challenge_title}</p>
                    <p>{e.status.replaceAll("_", " ")}</p>
                  </details>
                </td>
                <td>
                  <span className="badge">{e.level}</span>
                </td>
                <td>{e.domain}</td>
                <td>
                  {consent ? (
                    <div className="consent-toggle">
                      <span className="visibility">
                        {e.visible ? <Eye size={13} /> : <LockKeyhole size={13} />}
                      </span>
                      <Switch
                        aria-label={`Share ${e.name} with companies`}
                        checked={e.visible}
                        onCheckedChange={(visible) => void setSharing(e, visible)}
                      />
                    </div>
                  ) : (
                    <span className="visibility">
                      {e.visible ? (
                        <>
                          <Eye />
                          Shared
                        </>
                      ) : (
                        <>
                          <LockKeyhole />
                          Private
                        </>
                      )}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {t.evidence.length === 0 && (
          <Empty
            title="Your evidence starts here"
            description="Validated competencies will appear after a university reviewer approves your work."
          />
        )}
      </div>
      <div className="table-note">
        <LockKeyhole />
        Your raw submissions are private. You decide which competencies to share.
      </div>
    </>
  );
}
const statusLabel: Record<string, string> = {
  demonstrated: "Demonstrated",
  partially_demonstrated: "Partially demonstrated",
  not_demonstrated: "Not demonstrated",
  not_evaluable: "Not evaluable",
};
function useSetSharing() {
  const t = useTalent();
  return async (e: Evidence, visible: boolean) => {
    if (!t.demo) {
      const result = await supabase.from("evidence").update({ visible }).eq("id", e.id);
      if (result.error) {
        toast.error(result.error.message);
        return;
      }
    }
    t.setEvidence((list) => list.map((v) => (v.id === e.id ? { ...v, visible } : v)));
    t.addAudit(
      "Sharing consent changed",
      { skill: e.name, visible: e.visible },
      { skill: e.name, visible },
    );
    toast.success(visible ? `${e.name} is visible to companies` : `${e.name} is private`);
  };
}
type SkillChip = {
  key: string;
  name: string;
  level: string;
  badge: EvidenceLevel;
  visible: boolean;
  source: string;
  sourceKind: "Source challenge" | "Linked work";
  result: string;
  reviewer: string;
  date: string;
  challengeId?: string | undefined;
  share: (visible: boolean) => void;
};
function SkillChips() {
  const t = useTalent();
  const setSharing = useSetSharing();
  const setWorkSharing = useSetWorkSharing();
  const [openKey, setOpenKey] = useState("");
  const chips: SkillChip[] = [
    ...t.evidence.map((e) => ({
      key: e.id,
      name: e.name,
      level: e.level,
      badge: "Verified" as const,
      visible: e.visible,
      source: e.challenge_title,
      sourceKind: "Source challenge" as const,
      result: statusLabel[e.status] ?? e.status,
      reviewer: e.reviewer ?? "University reviewer",
      date: e.date,
      challengeId: t.challenges.find((c) => c.title === e.challenge_title)?.id,
      share: (visible: boolean) => void setSharing(e, visible),
    })),
    ...t.linkedWork.flatMap((w) =>
      w.suggestions
        .filter((s) => s.status !== "suggested")
        .map((s) => ({
          key: s.id,
          name: skillName(s.skill_id),
          level: s.level[0]?.toUpperCase() + s.level.slice(1),
          badge: (s.status === "reviewed" ? "Reviewed" : "Linked") as EvidenceLevel,
          visible: w.visible,
          source: w.title,
          sourceKind: "Linked work" as const,
          result: s.evidence,
          reviewer: s.reviewer_name ?? "Not reviewed",
          date: w.created_at.slice(0, 10),
          share: (visible: boolean) => void setWorkSharing(w, visible),
        })),
    ),
  ];
  const sorted = sortCandidateEvidence(chips.map((c) => ({ ...c, evidence_level: c.badge })));
  const open = sorted.find((c) => c.key === openKey);
  if (!chips.length)
    return (
      <Empty
        title="No skills yet"
        description="Skills appear here after a university reviewer approves your work."
      />
    );
  return (
    <>
      <div className="skill-chips">
        {sorted.map((c) => (
          <div className="skill-chip" key={c.key}>
            <button
              type="button"
              className="skill-chip-name"
              onClick={() => setOpenKey(c.key)}
              aria-label={`Show details for ${c.name}`}
            >
              <strong>{c.name}</strong>
              <EvidenceBadge level={c.badge} />
              <span>{c.level}</span>
            </button>
            <label className="skill-chip-share">
              <Switch
                aria-label={`Share ${c.name} from ${c.source} with companies`}
                checked={c.visible}
                onCheckedChange={c.share}
              />
              {c.visible ? "Shared" : "Private"}
            </label>
          </div>
        ))}
      </div>
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpenKey("")}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{open?.name}</SheetTitle>
            <SheetDescription>{open?.sourceKind}</SheetDescription>
          </SheetHeader>
          {open && (
            <div className="side-panel">
              <h3>{open.source}</h3>
              <EvidenceBadge level={open.badge} />
              <dl>
                <dt>{open.badge === "Verified" ? "Result" : "Evidence"}</dt>
                <dd>{open.result}</dd>
                <dt>Level</dt>
                <dd>{open.level}</dd>
                <dt>Reviewer</dt>
                <dd>{open.reviewer}</dd>
                <dt>Date</dt>
                <dd>{dateLabel(open.date)}</dd>
                <dt>Visibility</dt>
                <dd>
                  {open.visible ? "Shared with companies" : "Private"}
                  {open.sourceKind === "Linked work" && " (applies to the whole linked item)"}
                </dd>
              </dl>
              {open.challengeId && (
                <Link to="/challenges/$id" params={{ id: open.challengeId }} className="card-link">
                  Open challenge <ArrowRight />
                </Link>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
export function OverviewView() {
  const t = useTalent();
  if (t.role === "Company") return <CompanyOverview />;
  if (t.role === "University Reviewer") return <ReviewerOverview />;
  if (t.role === "Admin") return <AdminOverview />;
  const first = t.demo
    ? t.demoProfile.display_name.split(" ")[0]
    : (t.account?.profile.display_name.split(" ")[0] ?? "there");
  const open = t.challenges.filter((c) => challengeOpen(c)).slice(0, 2);
  return (
    <TalentLayout title="Overview">
      <Heading title={`Hi ${first}`} />
      <div className="section-heading">
        <h2>Challenges for you</h2>
        <Link to="/challenges">
          All challenges <ArrowRight />
        </Link>
      </div>
      {open.length ? (
        <div className="challenge-grid">
          {open.map((c, i) => (
            <ChallengeCard key={c.id} challenge={c} featured={i === 0} />
          ))}
        </div>
      ) : (
        <Empty
          title="No open challenges"
          description="New challenges appear here once published."
        />
      )}
      <div className="section-heading mt-8">
        <h2>My skills</h2>
        <Link to="/profile">
          Full profile <ArrowRight />
        </Link>
      </div>
      <SkillChips />
    </TalentLayout>
  );
}
function CompanyOverview() {
  const t = useTalent();
  const name = t.demo ? demoCompanyName : (t.requirements[0]?.company ?? "Your company");
  const published = t.requirements.filter((r) =>
    ["Published", "Candidates"].includes(requirementStage(r, t.challenges, t.submissions)),
  ).length;
  return (
    <TalentLayout title="Overview">
      <Heading
        title={name}
        description={`${t.requirements.length} ${t.requirements.length === 1 ? "requirement" : "requirements"} · ${published} published`}
        action={
          <Button asChild>
            <Link to="/requirements" search={{ new: true }}>
              <Plus />
              New requirement
            </Link>
          </Button>
        }
      />
      {t.requirements.map((r) => {
        const stage = requirementStage(r, t.challenges, t.submissions);
        const current = requirementStages.indexOf(stage);
        return (
          <div className="list-row" key={r.id}>
            <div className="min-w-0">
              <h3>
                <Link to="/requirements" search={{ id: r.id }}>
                  {r.title}
                </Link>
              </h3>
              <p>{r.description}</p>
            </div>
            <ol className="stage-track" aria-label={`Status: ${stage}`}>
              {requirementStages.map((s, i) => (
                <li
                  key={s}
                  className={`${i <= current ? "done" : ""} ${i === current ? "current" : ""}`}
                >
                  {s}
                </li>
              ))}
            </ol>
          </div>
        );
      })}
      {!t.requirements.length && (
        <Empty
          title="No requirements yet"
          description="Create your first requirement to start a challenge."
        />
      )}
    </TalentLayout>
  );
}
function ReviewerOverview() {
  const t = useTalent();
  const waiting =
    t.submissions.filter((s) => s.ai && !s.human).length +
    t.challenges.filter((c) => c.status === "In review").length +
    t.linkedWork.filter((w) => w.review_status === "requested").length;
  return (
    <TalentLayout title="Review queue">
      <Heading title="Review queue" description={`${waiting} awaiting review`} />
      <ReviewQueue />
    </TalentLayout>
  );
}
function AdminOverview() {
  return (
    <TalentLayout title="Competency search">
      <Heading title="Competency search" />
      <CompetencySearch directoryOnly />
    </TalentLayout>
  );
}
export function Empty({ title, description }: { title: string; description: string }) {
  return (
    <div className="empty">
      <Files />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
export function ChallengesView() {
  const t = useTalent();
  const [search, setSearch] = useState("");
  const [domain, setDomain] = useState("All domains");
  const [type, setType] = useState("All types");
  const list = t.challenges.filter(
    (c) =>
      c.status === "Published" &&
      `${c.title} ${c.company} ${c.skills.map(skillName).join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (domain === "All domains" || c.domain === domain) &&
      (type === "All types" || c.type === type),
  );
  return (
    <TalentLayout title="Explore challenges">
      <Heading title="Challenges" />
      <div className="toolbar">
        <div className="search-input">
          <Search />
          <input
            className="field"
            placeholder="Search challenges or skills…"
            aria-label="Search challenges"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="field"
          aria-label="Filter domain"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
        >
          {["All domains", ...new Set(t.challenges.map((c) => c.domain))].map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select
          className="field"
          aria-label="Filter challenge type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option>All types</option>
          <option value="digital">Digital</option>
          <option value="physical">On campus</option>
        </select>
      </div>
      <div className="section-heading">
        <h2>
          {list.length} {list.length === 1 ? "challenge" : "challenges"}
        </h2>
      </div>
      <div className="challenge-grid">
        {list.map((c, i) => (
          <ChallengeCard key={c.id} challenge={c} featured={i === 0} />
        ))}
      </div>
      {!list.length && (
        <Empty title="No matching challenges" description="Try another skill or remove a filter." />
      )}
    </TalentLayout>
  );
}
export function ChallengeDetailView({ id }: { id: string }) {
  const t = useTalent();
  const c = t.challenges.find((c) => c.id === id);
  const [submitting, setSubmitting] = useState(false);
  if (!c)
    return (
      <TalentLayout title="Challenge">
        <Empty
          title="Challenge not found"
          description="Return to Explore challenges to choose an available challenge."
        />
      </TalentLayout>
    );
  return (
    <TalentLayout title="Challenge details">
      <Link to="/challenges" className="card-link mb-6">
        <ArrowLeft />
        All challenges
      </Link>
      <Heading
        eyebrow={`${c.company.toUpperCase()} · ${c.domain.toUpperCase()}`}
        title={c.title}
        description={c.description}
        action={<Badge status={c.status}>{c.status}</Badge>}
      />
      <div className="detail-grid">
        <section>
          {submitting ? (
            <SubmissionForm challenge={c} onCancel={() => setSubmitting(false)} />
          ) : (
            <>
              <div className="detail-section">
                <h2>The context</h2>
                <p>{c.content.context}</p>
              </div>
              <div className="detail-section">
                <h2>Your challenge</h2>
                <p>{c.content.instructions}</p>
              </div>
              <div className="detail-section">
                <h2>What you’ll deliver</h2>
                <ul>
                  {c.content.deliverables.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
                {c.domain === "Logistics" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => {
                      const lines = [
                        "timestamp,forklift_id,shift,vibration,breakdown",
                        "2026-10-01T08:00:00,F01,day,2.1,0",
                        "2026-10-01T08:00:00,F01,day,2.1,0",
                        "2026-10-01T22:00:00,F01,night,,1",
                        "2026-10-01T23:00:00,F01,night,6.8,1",
                        "2026-10-02T00:00:00,F02,night,5.4,1",
                        "2026-10-02T08:00:00,F02,day,2.8,0",
                      ];
                      const url = URL.createObjectURL(
                        new Blob([lines.join("\n")], { type: "text/csv" }),
                      );
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "synthetic-forklift-sensor-logs.csv";
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success("Synthetic sample dataset downloaded");
                    }}
                  >
                    <Download />
                    Download sample sensor logs
                  </Button>
                )}
              </div>
              <div className="detail-section">
                <h2>What reviewers will look for</h2>
                {c.content.evaluation_criteria.map((r) => (
                  <div className="criteria-row" key={r.skill_id}>
                    <strong>{r.criterion}</strong>
                    <p>{r.what_good_looks_like}</p>
                  </div>
                ))}
                <AiWhy
                  value={
                    c.original ??
                    "This challenge was drafted around the required competencies. The university reviews its relevance, feasibility and evaluation criteria before publishing."
                  }
                />
              </div>
            </>
          )}
        </section>
        <aside className="detail-side">
          <h3>At a glance</h3>
          <dl>
            <dt>Estimated time</dt>
            <dd>{c.hours} hours · maximum 6 hours</dd>
            <dt>Deadline</dt>
            <dd>{dateLabel(c.deadline)}</dd>
            <dt>Challenge format</dt>
            <dd>
              {c.type === "digital"
                ? "Digital · Work at your own pace"
                : "Physical · Supervised on campus"}
            </dd>
            <dt>Subject domain</dt>
            <dd>{c.domain}</dd>
          </dl>
          <h3>Competencies you can demonstrate</h3>
          <div className="skill-tags">
            {c.skills.map((s) => (
              <span key={s} className="skill-tag">
                {skillName(s)}
              </span>
            ))}
          </div>
          <div className="ai-note">
            <ShieldCheck />
            University-approved
          </div>
          {t.role === "Student" && (
            <Button
              className="w-full my-4"
              disabled={!challengeOpen(c) || submitting}
              onClick={() => setSubmitting(true)}
            >
              {challengeOpen(c) ? "Submit your work" : "Deadline has passed"}
              <ArrowRight />
            </Button>
          )}
          <p>
            You may reuse your reviewed evidence or take this challenge again. There is no ranking,
            overall score, or pass/fail.
          </p>
          <div className="detail-section">
            <LockKeyhole size={18} />
            <h3>Your work stays private</h3>
            <p>
              Only you and university reviewers can see your raw submission. You choose which
              reviewed competencies are visible to companies.
            </p>
          </div>
        </aside>
      </div>
    </TalentLayout>
  );
}
function SubmissionForm({ challenge, onCancel }: { challenge: Challenge; onCancel: () => void }) {
  const t = useTalent();
  const navigate = useNavigate();
  const submit = useServerFn(submitWork);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    repo_url: "",
    summary: "",
    first_try: "",
    changes_and_why: "",
    more_time: "",
    checkpoint_note: "",
    supervisor_observations: "",
  });
  const field = (key: keyof typeof form, label: string, placeholder: string, required = true) => (
    <label>
      {label}
      <textarea
        className="field"
        value={form[key]}
        required={required}
        minLength={required ? 10 : undefined}
        maxLength={3000}
        placeholder={placeholder}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </label>
  );
  const handle = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.repo_url && !file) {
      toast.error("Add a GitHub repository link or upload your work.");
      return;
    }
    setSaving(true);
    try {
      let path: string | undefined;
      let text: string | undefined;
      if (file) {
        if (file.size > 20 * 1024 * 1024) throw new Error("Files must be 20 MB or smaller.");
        if (!t.demo && t.user) {
          path = `${t.user.id}/${crypto.randomUUID()}/${file.name.replace(/[^a-zA-Z0-9_.-]/g, "_")}`;
          const upload = await supabase.storage.from("submissions").upload(path, file);
          if (upload.error) throw new Error(upload.error.message);
        }
        if (file.type.startsWith("text/") || /\.(csv|txt|md|py|ipynb)$/.test(file.name))
          text = (await file.text()).slice(0, 40000);
      }
      const reflection = {
        first_try: form.first_try,
        changes_and_why: form.changes_and_why,
        more_time: form.more_time,
      };
      let id: string = crypto.randomUUID();
      if (!t.demo) {
        const result = await submit({
          data: {
            challenge_id: challenge.id,
            repo_url: form.repo_url,
            summary: form.summary,
            reflection,
            checkpoint_note: form.checkpoint_note,
            supervisor_observations: form.supervisor_observations,
            ...(path ? { file_path: path } : {}),
            ...(text ? { file_text: text } : {}),
          },
        });
        id = result.id;
      }
      const s: Submission = {
        id,
        challenge_id: challenge.id,
        student_name: t.demo ? "Lena Fischer" : (t.account?.profile.display_name ?? "You"),
        summary: form.summary,
        repo_url: form.repo_url,
        reflection,
        checkpoint_note: form.checkpoint_note,
        supervisor_observations: form.supervisor_observations,
        ...(path ? { file_path: path } : {}),
        status: "Submitted",
        ai: null,
        human: null,
      };
      t.setSubmissions((list) => [s, ...list]);
      t.addAudit("Submission received", null, {
        challenge: challenge.title,
        student: s.student_name,
      });
      toast.success("Your work has been submitted");
      try {
        const result = assessmentSchema.parse(
          await t.runAi(
            "assess-submission",
            t.demo
              ? assessmentInput(challenge.content, { ...s, file_text: text })
              : { submission_id: id },
          ),
        );
        t.setSubmissions((list) =>
          list.map((v) => (v.id === id ? { ...v, status: pendingReviewStatus, ai: result } : v)),
        );
      } catch {
        /* Submission is saved; its assessment can be retried. */
      }
      if (!t.demo) await t.refresh();
      await navigate({ to: "/submissions" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSaving(false);
    }
  };
  return (
    <form className="form-grid" onSubmit={handle}>
      <h2 className="text-lg font-semibold">Submit your work</h2>
      <label>
        GitHub repository link
        <input
          className="field"
          type="url"
          placeholder="https://github.com/your-name/your-project"
          maxLength={500}
          value={form.repo_url}
          onChange={(e) => setForm({ ...form, repo_url: e.target.value })}
        />
        <small>
          Use a repository link and/or upload a file. Reviewers must be able to access it.
        </small>
      </label>
      <label>
        Your files
        <input
          className="field"
          type="file"
          aria-label="Upload submission file"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <small>Private upload · Maximum 20 MB</small>
      </label>
      {field("summary", "Final summary", "What did you find? What are the important limitations?")}
      <h3 className="text-base font-semibold mt-2">Reflect on your process</h3>
      {field("first_try", "What did you try first?", "Describe your initial approach.")}
      {field(
        "changes_and_why",
        "What did you change and why?",
        "Explain the decisions that shaped your final work.",
      )}
      {field(
        "more_time",
        "What would you do with more time?",
        "Which uncertainties would you investigate next?",
      )}
      {field(
        "checkpoint_note",
        "Checkpoint note (optional)",
        "Add context from a mid-project check-in.",
        false,
      )}
      {challenge.type === "physical" &&
        field(
          "supervisor_observations",
          "Supervisor observations (optional)",
          "Observations from your supervised session.",
          false,
        )}
      <div className="form-actions">
        <Button type="submit" disabled={saving || t.busy}>
          {saving ? <LoaderCircle className="animate-spin" /> : <Upload />}
          {saving ? "Submitting…" : "Submit for review"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      <p className="table-note">
        <LockKeyhole />
        Your submission is private and is never shared with companies.
      </p>
    </form>
  );
}
export function SubmissionsView() {
  const t = useTalent();
  const [selected, setSelected] = useState<Submission | null>(null);
  return (
    <TalentLayout title="My submissions" allow={["Student"]}>
      <Heading
        title="My submissions"
        action={
          <Button asChild variant="outline">
            <Link to="/challenges">
              <Plus />
              Explore challenges
            </Link>
          </Button>
        }
      />
      {t.submissions.length === 0 ? (
        <Empty
          title="No submissions yet"
          description="Choose a challenge and show what you can do."
        />
      ) : (
        t.submissions.map((s) => (
          <div key={s.id} className="list-row">
            <div>
              <h3>
                {t.challenges.find((c) => c.id === s.challenge_id)?.title ?? "Practical challenge"}
              </h3>
              <p>
                {s.summary.slice(0, 130)}
                {s.summary.length > 130 ? "…" : ""}
              </p>
              <Badge status={s.status}>{s.status}</Badge>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setSelected(s)}>
                View results <ArrowUpRight />
              </Button>
              {!s.ai && (
                <Button
                  size="sm"
                  disabled={t.busy}
                  onClick={async () => {
                    const source = t.challenges.find((c) => c.id === s.challenge_id);
                    try {
                      const result = assessmentSchema.parse(
                        await t.runAi(
                          "assess-submission",
                          t.demo && source
                            ? assessmentInput(source.content, s)
                            : { submission_id: s.id },
                        ),
                      );
                      t.setSubmissions((list) =>
                        list.map((v) =>
                          v.id === s.id ? { ...v, ai: result, status: pendingReviewStatus } : v,
                        ),
                      );
                      if (!t.demo) t.refresh();
                    } catch {}
                  }}
                >
                  <RefreshCw />
                  Retry assessment
                </Button>
              )}
            </div>
          </div>
        ))
      )}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selected?.human ? "Human-validated result" : "Submission status"}
            </DialogTitle>
            <DialogDescription>
              {selected?.human
                ? "Validated by a university reviewer. Visibility is controlled on your profile."
                : "AI suggestions are provisional until a university reviewer validates your work."}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <>
              <p className="text-xs leading-6 text-muted-foreground">{selected.summary}</p>
              <div className="criteria-row">
                <strong>Your reflection</strong>
                <p>{selected.reflection.first_try}</p>
                <p>{selected.reflection.changes_and_why}</p>
                <p>{selected.reflection.more_time}</p>
              </div>
              {(selected.human ?? selected.ai)?.results.map((r) => (
                <div key={r.skill_id} className="criteria-row">
                  <div className="flex justify-between gap-3">
                    <strong>{r.criterion}</strong>
                    <Badge status={r.status}>{r.status.replaceAll("_", " ")}</Badge>
                  </div>
                  <p>{r.reasoning}</p>
                  <details className="why">
                    <summary>Evidence & confidence</summary>
                    <p>{r.evidence.join(" ")}</p>
                    <p>Confidence: {r.confidence}</p>
                  </details>
                </div>
              ))}
              {(selected.human ?? selected.ai)?.not_evaluable_notes.map((n) => (
                <p key={n} className="text-xs text-muted-foreground">
                  {n}
                </p>
              ))}
              {selected.ai && <AiWhy value={selected.ai} />}
              <div className="form-actions">
                {selected.human && (
                  <Button asChild>
                    <Link to="/profile">
                      Manage sharing <Eye />
                    </Link>
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </TalentLayout>
  );
}
export function ProfileView() {
  const t = useTalent();
  return (
    <TalentLayout title="My competency profile" allow={["Student"]}>
      <Heading title="My competency profile" />
      <div className="profile-heading">
        <span className="avatar">
          {t.demo ? "LF" : (t.account?.profile.display_name ?? "You").slice(0, 2).toUpperCase()}
        </span>
        <div>
          <h2>
            {t.demo
              ? t.demoProfile.display_name
              : (t.account?.profile.display_name ?? "Your profile")}
          </h2>
          <p>
            {t.demo
              ? "B.Sc. Computer science · Otto von Guericke University Magdeburg"
              : (t.account?.profile.domain ?? "Student · OVGU Magdeburg")}
          </p>
          <Badge status="success">
            <ShieldCheck size={11} />
            {t.evidence.length} Verified competencies
          </Badge>
        </div>
        <Button asChild variant="outline" size="sm" className="ml-auto">
          <Link to="/settings">
            Edit profile <ArrowUpRight />
          </Link>
        </Button>
      </div>
      <div className="section-heading">
        <div>
          <h2>Verified competencies</h2>
          <p>
            Companies can see only competencies you make visible. Your original work stays private.
          </p>
        </div>
      </div>
      <CompetencyTable consent />
      {t.role === "Student" && <LinkedWorkSection />}
    </TalentLayout>
  );
}
export function RequirementsView({
  startCreating = false,
  openId,
}: {
  startCreating?: boolean;
  openId?: string | undefined;
}) {
  const t = useTalent();
  const [creating, setCreating] = useState(startCreating);
  useEffect(() => {
    if (startCreating) setCreating(true);
  }, [startCreating]);
  const [selected, setSelected] = useState<string | null>(openId ?? null);
  useEffect(() => {
    if (openId) {
      setSelected(openId);
      setCreating(false);
    }
  }, [openId]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [company, setCompany] = useState("ElbeLogistik GmbH");
  const [type, setType] = useState<"digital" | "physical">("digital");
  const [feedback, setFeedback] = useState("");
  const [draft, setDraft] = useState<Challenge["content"] | null>(null);
  const [original, setOriginal] = useState<Challenge["content"] | null>(null);
  const [deadline, setDeadline] = useState("2027-01-29");
  const r = t.requirements.find((r) => r.id === selected);
  const canCreate = t.role === "Company";
  async function create(e: FormEvent) {
    e.preventDefault();
    if (!canCreate) {
      toast.error("Switch to Company to create a requirement.");
      return;
    }
    try {
      let id: string = crypto.randomUUID();
      if (!t.demo) {
        let co = await supabase
          .from("companies")
          .select("id")
          .eq("owner_id", t.user?.id ?? "")
          .limit(1)
          .maybeSingle();
        if (co.error) throw new Error(co.error.message);
        if (!co.data) {
          const insert = await supabase
            .from("companies")
            .insert({
              owner_id: t.user?.id ?? "",
              name: company,
              description: "University partner",
            })
            .select("id")
            .single();
          if (insert.error) throw new Error(insert.error.message);
          co = { ...co, data: insert.data };
        }
        if (!co.data) throw new Error("Company profile could not be created");
        const result = await supabase
          .from("requirements")
          .insert({ owner_id: t.user?.id ?? "", company_id: co.data.id, title, description })
          .select("id")
          .single();
        if (result.error) throw new Error(result.error.message);
        id = result.data.id;
      }
      const output = extractedSchema.parse(
        await t.runAi("extract-skills", {
          requirement_id: id,
          title,
          description,
          skill_catalog: catalog,
        }),
      );
      const req = {
        id,
        title,
        description,
        company: t.demo ? demoCompanyName : company,
        skills: output.skills,
        status: "Draft",
        ...(t.user && !t.demo ? { owner_id: t.user.id } : {}),
      };
      if (!t.demo) {
        const save = await supabase
          .from("requirements")
          .update({ skills: output.skills as NonNullable<Json> })
          .eq("id", id);
        if (save.error) throw new Error(save.error.message);
      }
      t.setRequirements((list) => [req, ...list]);
      setSelected(id);
      setCreating(false);
      t.addAudit("Requirement created", null, req);
      toast.success("Requirement created and skills extracted");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create requirement");
    }
  }
  async function generate() {
    if (!r) return;
    try {
      const c = challengeSchema.parse(
        await t.runAi("generate-challenge", {
          requirement_id: r.id,
          title: r.title,
          description: r.description,
          skills: r.skills,
          challenge_type: type,
          ...(feedback ? { feedback } : {}),
        }),
      );
      setDraft(c);
      setOriginal(c);
      toast.success("Challenge draft ready for your review");
    } catch {}
  }
  async function sendReview() {
    if (!r || !draft) return;
    if (new Date(deadline + "T23:59:00Z") <= new Date()) {
      toast.error("Choose a future deadline");
      return;
    }
    try {
      const content = challengeSchema.parse(draft);
      let id: string = crypto.randomUUID();
      if (!t.demo) {
        const result = await supabase
          .from("challenges")
          .insert({
            requirement_id: r.id,
            owner_id: t.user?.id ?? "",
            title: content.title,
            company: r.company,
            domain: companyDomain(r.company),
            description: content.context,
            content: content as NonNullable<Json>,
            ai_original: (original ?? content) as NonNullable<Json>,
            status: "In review",
            deadline: deadline + "T23:59:00Z",
            estimated_hours: content.estimated_time_hours,
            skill_ids: r.skills.map((s) => s.skill_id),
            type,
          })
          .select("id")
          .single();
        if (result.error) throw new Error(result.error.message);
        id = result.data.id;
      }
      t.setChallenges((list) => [
        {
          id,
          title: content.title,
          company: r.company,
          domain: companyDomain(r.company),
          description: content.context,
          type,
          hours: content.estimated_time_hours,
          deadline,
          status: "In review",
          requirement_id: r.id,
          ...(t.user && !t.demo ? { owner_id: t.user.id } : {}),
          skills: r.skills.map((s) => s.skill_id),
          content,
          original,
        },
        ...list,
      ]);
      t.addAudit("Challenge sent for human review", original, content);
      setDraft(null);
      setSelected(null);
      toast.success("Sent to a university reviewer. Not published yet.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save challenge");
    }
  }
  return (
    <TalentLayout title="Company requirements" allow={["Company", "Admin"]}>
      <Heading
        title="Requirements"
        action={
          canCreate && (
            <Button
              onClick={() => {
                setCreating(true);
                setSelected(null);
                setDraft(null);
              }}
            >
              <Plus />
              New requirement
            </Button>
          )
        }
      />
      {creating ? (
        <form className="form-grid" onSubmit={create}>
          <label>
            Company name
            <input
              className="field"
              value={t.demo ? demoCompanyName : company}
              readOnly={t.demo}
              onChange={(e) => setCompany(e.target.value)}
              required
              maxLength={150}
            />
          </label>
          <label>
            Requirement title
            <input
              className="field"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Werkstudent · Data analysis"
              required
              minLength={5}
              maxLength={180}
            />
          </label>
          <label>
            Describe the practical skills you need
            <textarea
              className="field"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will the student actually work on?"
              required
              minLength={20}
              maxLength={5000}
            />
          </label>
          <div className="form-actions">
            <Button disabled={t.busy} type="submit">
              <Sparkles />
              Extract skills
            </Button>
            <Button variant="outline" type="button" onClick={() => setCreating(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : r ? (
        <>
          <Button
            variant="ghost"
            className="mb-4"
            onClick={() => {
              setSelected(null);
              setDraft(null);
            }}
          >
            <ArrowLeft />
            All requirements
          </Button>
          <h2 className="text-xl font-semibold">{r.title}</h2>
          <p className="text-xs text-muted-foreground leading-7 mt-2">{r.description}</p>
          {!r.skills.length ? (
            <p className="coverage-line">Skills have not been extracted yet.</p>
          ) : (
            <>
              <div className="detail-section mt-5">
                <h2>Extracted competencies</h2>
                <div className="skill-tags">
                  {r.skills.map((s) => (
                    <span key={s.skill_id} className="skill-tag">
                      {s.name} · {s.level}
                    </span>
                  ))}
                </div>
                <AiWhy value={r.skills} />
              </div>
              <div className="coverage-line">
                <div>
                  <strong>
                    {t.demo
                      ? demoCandidates.filter((c) =>
                          c.evidence.some(
                            (e) => e.visible && r.skills.some((s) => s.skill_id === e.skill_id),
                          ),
                        ).length
                      : new Set(
                          t.evidence
                            .filter(
                              (e) => e.visible && r.skills.some((s) => s.skill_id === e.skill_id),
                            )
                            .map((e) => e.student_id),
                        ).size}{" "}
                    students already have reviewed evidence for these skills
                  </strong>
                  <p>
                    {t.demo
                      ? "Missing coverage: " +
                        (r.skills
                          .filter(
                            (s) =>
                              !demoCandidates.some((c) =>
                                c.evidence.some((e) => e.visible && e.skill_id === s.skill_id),
                              ),
                          )
                          .map((s) => s.name)
                          .join(", ") || "All required skills have some coverage.")
                      : "Missing coverage: " +
                        (r.skills
                          .filter(
                            (s) => !t.evidence.some((e) => e.visible && e.skill_id === s.skill_id),
                          )
                          .map((s) => s.name)
                          .join(", ") || "All required skills have some coverage.")}
                  </p>
                </div>
                <Link to="/matches">
                  Review coverage <ArrowUpRight />
                </Link>
              </div>
            </>
          )}
          {canCreate && !draft && r.skills.length > 0 && (
            <div className="form-actions">
              <select
                className="field w-auto"
                aria-label="Challenge type"
                value={type}
                onChange={(e) => setType(e.target.value as typeof type)}
              >
                <option value="digital">Digital challenge</option>
                <option value="physical">Physical challenge</option>
              </select>
              <Button onClick={generate} disabled={t.busy}>
                <Sparkles />
                Generate challenge
              </Button>
            </div>
          )}
          {draft && (
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                sendReview();
              }}
            >
              <AiWhy value={original} />
              <label>
                Challenge title
                <input
                  className="field"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  required
                  maxLength={180}
                />
              </label>
              <label>
                Context
                <textarea
                  className="field"
                  value={draft.context}
                  onChange={(e) => setDraft({ ...draft, context: e.target.value })}
                  required
                  maxLength={5000}
                />
              </label>
              <label>
                Instructions
                <textarea
                  className="field"
                  value={draft.instructions}
                  onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
                  required
                  maxLength={5000}
                />
              </label>
              <label>
                Deliverables (one per line)
                <textarea
                  className="field"
                  value={draft.deliverables.join("\n")}
                  onChange={(e) =>
                    setDraft({ ...draft, deliverables: e.target.value.split("\n").filter(Boolean) })
                  }
                  required
                />
              </label>
              <label>
                Estimated hours
                <input
                  className="field"
                  type="number"
                  min="1"
                  max="6"
                  value={draft.estimated_time_hours}
                  onChange={(e) =>
                    setDraft({ ...draft, estimated_time_hours: Number(e.target.value) })
                  }
                  required
                />
              </label>
              <label>
                Deadline
                <input
                  className="field"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                />
              </label>
              <h3 className="font-semibold">Evaluation criteria</h3>
              {draft.evaluation_criteria.map((criterion, i) => (
                <div className="form-grid" key={i}>
                  <label>
                    Criterion
                    <input
                      className="field"
                      value={criterion.criterion}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          evaluation_criteria: draft.evaluation_criteria.map((c, j) =>
                            i === j ? { ...c, criterion: e.target.value } : c,
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    What good looks like
                    <textarea
                      className="field"
                      value={criterion.what_good_looks_like}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          evaluation_criteria: draft.evaluation_criteria.map((c, j) =>
                            i === j ? { ...c, what_good_looks_like: e.target.value } : c,
                          ),
                        })
                      }
                    />
                  </label>
                </div>
              ))}
              <label>
                Regeneration feedback
                <textarea
                  className="field"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="What would you like the draft to change?"
                  maxLength={2000}
                />
              </label>
              <div className="form-actions">
                <Button disabled={t.busy} type="submit">
                  <ShieldCheck />
                  Send for university review
                </Button>
                <Button variant="outline" type="button" disabled={t.busy} onClick={generate}>
                  <RefreshCw />
                  Regenerate
                </Button>
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => {
                    t.addAudit("AI challenge rejected", original, null);
                    setDraft(null);
                    toast.success("Draft rejected");
                  }}
                >
                  Reject draft
                </Button>
              </div>
            </form>
          )}
        </>
      ) : (
        <>
          {t.requirements.map((r) => (
            <div className="list-row" key={r.id}>
              <div>
                <h3>{r.title}</h3>
                <p>
                  {r.company} · {r.description}
                </p>
                <div className="skill-tags mt-3">
                  {r.skills.map((s) => (
                    <span key={s.skill_id} className="skill-tag">
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge status={requirementStage(r, t.challenges, t.submissions)}>
                  {requirementStage(r, t.challenges, t.submissions)}
                </Badge>
                <Button variant="outline" size="sm" onClick={() => setSelected(r.id)}>
                  View requirement <ArrowUpRight />
                </Button>
              </div>
            </div>
          ))}
          {!t.requirements.length && (
            <Empty
              title="No requirements yet"
              description="Create your first job or project requirement."
            />
          )}
        </>
      )}
      {t.error && (
        <div className="error-banner mt-4">
          {t.error}
          <Button
            variant="outline"
            size="sm"
            className="ml-3"
            onClick={r ? generate : () => setCreating(true)}
          >
            <RefreshCw />
            Retry
          </Button>
        </div>
      )}
    </TalentLayout>
  );
}
export function ReviewView({ openChallenge }: { openChallenge?: string | undefined }) {
  return (
    <TalentLayout title="Review queue" allow={["University Reviewer"]}>
      <Heading title="Review queue" />
      <ReviewQueue history openChallenge={openChallenge} />
    </TalentLayout>
  );
}
function ReviewQueue({
  history = false,
  openChallenge,
}: {
  history?: boolean;
  openChallenge?: string | undefined;
}) {
  const t = useTalent();
  const [openId, setOpenId] = useState(openChallenge ?? "");
  useEffect(() => setOpenId(openChallenge ?? ""), [openChallenge]);
  const reviewChallenge = t.challenges.find((c) => c.id === openId && c.status === "In review");
  const setReviewChallenge = (c: Challenge | null) => setOpenId(c?.id ?? "");
  const eligible = canPublish(t.role);
  const submissions = t.submissions.filter((s) => s.ai && !s.human);
  const reviewed = t.submissions.filter((s) => s.human);
  const drafts = t.challenges.filter((c) => c.status === "In review");
  const linkedWork = t.linkedWork.filter((w) => w.review_status === "requested");
  async function approveChallenge(c: Challenge) {
    if (!eligible) {
      toast.error("Only a university reviewer can approve challenges");
      return;
    }
    if (!t.demo) {
      const result = await supabase
        .from("challenges")
        .update({ status: "Published", reviewer_id: t.user?.id ?? "" })
        .eq("id", c.id);
      if (result.error) {
        toast.error(result.error.message);
        return;
      }
    }
    t.setChallenges((list) => list.map((v) => (v.id === c.id ? { ...v, status: "Published" } : v)));
    t.setRequirements((list) =>
      list.map((r) => (r.id === c.requirement_id ? { ...r, status: "Published" } : r)),
    );
    t.addAudit("Challenge approved and published", c.original, c.content);
    toast.success("Challenge approved and published");
    setReviewChallenge(null);
  }
  if (reviewChallenge)
    return (
      <>
        <Button variant="ghost" onClick={() => setReviewChallenge(null)}>
          <ArrowLeft />
          Review queue
        </Button>
        <h2 className="text-xl font-semibold my-5">{reviewChallenge.title}</h2>
        <div className="detail-section">
          <h2>Context & instructions</h2>
          <p>{reviewChallenge.content.context}</p>
          <p>{reviewChallenge.content.instructions}</p>
        </div>
        <div className="detail-section">
          <h2>Deliverables</h2>
          <ul>
            {reviewChallenge.content.deliverables.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <p>
            {reviewChallenge.hours} hours · Deadline {dateLabel(reviewChallenge.deadline)}
          </p>
        </div>
        <div className="detail-section">
          <h2>Evaluation criteria</h2>
          {reviewChallenge.content.evaluation_criteria.map((r) => (
            <div className="criteria-row" key={r.skill_id}>
              <strong>{r.criterion}</strong>
              <p>{r.what_good_looks_like}</p>
            </div>
          ))}
          <AiWhy value={reviewChallenge.original} />
        </div>
        <div className="form-actions">
          <Button disabled={!eligible} onClick={() => approveChallenge(reviewChallenge)}>
            <ShieldCheck />
            Approve & publish
          </Button>
          <Button
            variant="outline"
            disabled={!eligible}
            onClick={async () => {
              if (!t.demo) {
                const result = await supabase
                  .from("challenges")
                  .update({ status: "Rejected", reviewer_id: t.user?.id ?? "" })
                  .eq("id", reviewChallenge.id);
                if (result.error) {
                  toast.error(result.error.message);
                  return;
                }
              }
              t.setChallenges((list) =>
                list.map((c) => (c.id === reviewChallenge.id ? { ...c, status: "Rejected" } : c)),
              );
              t.addAudit("Challenge rejected", reviewChallenge.content, null);
              setReviewChallenge(null);
              toast.success("Challenge rejected");
            }}
          >
            Reject challenge
          </Button>
        </div>
      </>
    );
  return (
    <>
      {submissions.map((s) => (
        <div className="list-row" key={s.id}>
          <div>
            <h3>{t.challenges.find((c) => c.id === s.challenge_id)?.title ?? "Submission"}</h3>
            <p>{s.student_name} · Submission</p>
            <Badge status="AI assessed">{s.status}</Badge>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/review/$id" params={{ id: s.id }}>
              Review <ArrowUpRight />
            </Link>
          </Button>
        </div>
      ))}
      {linkedWork.map((w) => (
        <div className="list-row" key={w.id}>
          <div>
            <h3>{w.title}</h3>
            <p>{w.student_id === "lena" ? "Lena Fischer" : "Student"} · Linked work</p>
            <EvidenceBadge level="Linked" />
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/review/work/$id" params={{ id: w.id }}>
              Review linked work <ArrowUpRight />
            </Link>
          </Button>
        </div>
      ))}
      {drafts.map((c) => (
        <div className="list-row" key={c.id}>
          <div>
            <h3>{c.title}</h3>
            <p>
              {c.company} · {c.hours} hours · Challenge approval
            </p>
            <Badge status="In review">In review</Badge>
          </div>
          <Button variant="outline" size="sm" onClick={() => setReviewChallenge(c)}>
            Inspect challenge <ArrowUpRight />
          </Button>
        </div>
      ))}
      {!drafts.length && !submissions.length && !linkedWork.length && (
        <Empty
          title="The queue is clear"
          description="New challenge drafts, assessed submissions and linked-work requests will appear here."
        />
      )}
      {history && reviewed.length > 0 && (
        <>
          <div className="section-heading mt-8">
            <h2>Reviewed</h2>
          </div>
          {reviewed.map((s) => (
            <div className="list-row" key={s.id}>
              <div>
                <h3>{t.challenges.find((c) => c.id === s.challenge_id)?.title ?? "Submission"}</h3>
                <p>{s.student_name} · Human validated</p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/review/$id" params={{ id: s.id }}>
                  View <ArrowUpRight />
                </Link>
              </Button>
            </div>
          ))}
        </>
      )}
    </>
  );
}
type Decision = { status: Assessment["results"][number]["status"] | ""; comment: string };
export function ReviewDetailView({ id }: { id: string }) {
  const t = useTalent();
  const s = t.submissions.find((v) => v.id === id);
  if (!s)
    return (
      <TalentLayout title="Review submission" allow={["University Reviewer"]}>
        <Empty
          title="Submission not found"
          description="It may have been removed, or you do not have access to it."
        />
      </TalentLayout>
    );
  return <ReviewDetail key={s.id} submission={s} />;
}
function ReviewDetail({ submission: s }: { submission: Submission }) {
  const t = useTalent();
  const navigate = useNavigate();
  const approve = useServerFn(validateSubmission);
  const eligible = canPublish(t.role);
  const done = !!s.human;
  const ai = s.ai;
  const challenge = t.challenges.find((c) => c.id === s.challenge_id);
  const [saving, setSaving] = useState(false);
  const [decisions, setDecisions] = useState<Decision[]>(() =>
    (ai?.results ?? []).map((r, i) => {
      const h = s.human?.results[i];
      return h ? { status: h.status, comment: h.reasoning } : { status: "", comment: "" };
    }),
  );
  const decided = decisions.filter((d) => d.status).length;
  const total = ai?.results.length ?? 0;
  const changed = (ai?.results ?? []).filter(
    (r, i) => decisions[i]?.status && decisions[i]?.status !== r.status,
  ).length;
  async function submit() {
    if (!ai || !eligible || done || decided < total) return;
    const edited: Assessment = {
      results: ai.results.map((r, i) => {
        const d = decisions[i];
        const status = d?.status || r.status;
        return {
          ...r,
          status,
          reasoning:
            d?.comment.trim() ||
            (status === r.status
              ? "Reviewer agreed with the AI suggestion."
              : "Changed by reviewer."),
        };
      }),
      not_evaluable_notes: ai.not_evaluable_notes,
    };
    setSaving(true);
    try {
      if (!t.demo) {
        await approve({ data: { id: s.id, assessment: edited } });
        await t.refresh();
      } else {
        t.setSubmissions((list) =>
          list.map((v) => (v.id === s.id ? { ...v, human: edited, status: "Human validated" } : v)),
        );
        if (challenge) {
          const added = evidenceFromApproval(
            edited,
            challenge,
            "Dr. Anna Weber",
            new Date().toISOString().slice(0, 10),
          );
          t.setEvidence((list) => [
            ...added,
            ...list.filter((e) => !added.some((n) => n.id === e.id)),
          ]);
          t.addAudit("Evidence added to student profile (private)", null, added);
        }
      }
      t.addAudit("Assessment validated", ai, edited);
      toast.success("Approved. New skills are added to the profile as private.");
      await navigate({ to: "/review" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Validation failed");
    } finally {
      setSaving(false);
    }
  }
  return (
    <TalentLayout title="Review submission" allow={["University Reviewer"]}>
      <Button asChild variant="ghost">
        <Link to="/review">
          <ArrowLeft />
          Review queue
        </Link>
      </Button>
      <Heading
        title={challenge?.title ?? "Submission"}
        description={`${s.student_name} · ${s.status}`}
      />
      <div className="review-grid review-detail">
        <section className="review-panel">
          <h2>Student submission</h2>
          <div className="detail-section">
            <h2>Summary</h2>
            <p>{s.summary}</p>
            {s.repo_url && (
              <a href={s.repo_url} target="_blank" rel="noreferrer" className="card-link mt-4">
                Repository <ExternalLink size={13} />
              </a>
            )}
            {s.file_path && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={async () => {
                  const result = await supabase.storage
                    .from("submissions")
                    .createSignedUrl(s.file_path ?? "", 60);
                  if (result.error) {
                    toast.error(result.error.message);
                    return;
                  }
                  window.open(result.data.signedUrl, "_blank", "noopener,noreferrer");
                }}
              >
                <Download />
                View private file
              </Button>
            )}
          </div>
          <div className="detail-section">
            <h2>Reflection</h2>
            <h3>What did you try first?</h3>
            <p>{s.reflection.first_try}</p>
            <h3>What changed and why?</h3>
            <p>{s.reflection.changes_and_why}</p>
            <h3>With more time</h3>
            <p>{s.reflection.more_time}</p>
          </div>
          {s.checkpoint_note && (
            <div className="detail-section">
              <h2>Checkpoint</h2>
              <p>{s.checkpoint_note}</p>
            </div>
          )}
          {s.supervisor_observations && (
            <div className="detail-section">
              <h2>Supervisor observations</h2>
              <p>{s.supervisor_observations}</p>
            </div>
          )}
        </section>
        <section className="review-panel">
          <h2>Criteria</h2>
          {!ai && <Empty title="No AI suggestion yet" description="The assessment has not run." />}
          {ai?.results.map((r, i) => {
            const d = decisions[i] ?? { status: "", comment: "" };
            const differs = !!d.status && d.status !== r.status;
            return (
              <article className="criterion-card" key={`${r.skill_id}-${i}`}>
                <header>
                  <strong>{r.criterion}</strong>
                  {differs && <span className="changed-marker">Changed by reviewer</span>}
                </header>
                <div className="criterion-cols">
                  <div>
                    <h4>AI suggestion</h4>
                    <AiLabel />
                    <Badge status={r.status}>{statusLabel[r.status]}</Badge>
                    <p className="criterion-meta">Confidence: {r.confidence}</p>
                    <h5>Cited evidence</h5>
                    <ul className="cited-evidence">
                      {r.evidence.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                      {!r.evidence.length && <li>No evidence cited.</li>}
                    </ul>
                    <h5>Reasoning</h5>
                    <p className="criterion-reasoning">{r.reasoning}</p>
                    {r.status === "not_evaluable" && (
                      <p className="not-evaluable">
                        Not evaluable: the AI could not judge this criterion from the submission.
                      </p>
                    )}
                  </div>
                  <div>
                    <h4>Your decision</h4>
                    <select
                      className="field"
                      aria-label={`Your decision for ${r.criterion}`}
                      disabled={!eligible || done}
                      value={d.status}
                      onChange={(e) =>
                        setDecisions((list) =>
                          list.map((v, j) =>
                            j === i ? { ...v, status: e.target.value as Decision["status"] } : v,
                          ),
                        )
                      }
                    >
                      <option value="">Choose a status…</option>
                      {Object.entries(statusLabel).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <textarea
                      className="field"
                      aria-label={`Comment for ${r.criterion}`}
                      placeholder="Comment (optional)"
                      disabled={!eligible || done}
                      value={d.comment}
                      onChange={(e) =>
                        setDecisions((list) =>
                          list.map((v, j) => (j === i ? { ...v, comment: e.target.value } : v)),
                        )
                      }
                    />
                  </div>
                </div>
              </article>
            );
          })}
          {ai && ai.not_evaluable_notes.length > 0 && (
            <div className="not-evaluable">
              <strong>Not evaluable</strong>
              <ul>
                {ai.not_evaluable_notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
      <div className="review-bar">
        <span>
          {done
            ? "Already approved"
            : !eligible
              ? "Only a university reviewer can approve"
              : `${decided} of ${total} decisions made${changed ? ` · ${changed} changed` : ""}`}
        </span>
        <Button disabled={!eligible || done || !ai || decided < total || saving} onClick={submit}>
          <ShieldCheck />
          Approve and add to profile
        </Button>
      </div>
    </TalentLayout>
  );
}
export function MatchesView({
  openRequirement,
  autoRun = false,
}: {
  openRequirement?: string | undefined;
  autoRun?: boolean;
}) {
  return (
    <TalentLayout title="Competency search" allow={["Admin", "Company"]}>
      <Heading title="Competency search" />
      <CompetencySearch openRequirement={openRequirement} autoRun={autoRun} />
    </TalentLayout>
  );
}
function CompetencySearch({
  directoryOnly = false,
  openRequirement,
  autoRun = false,
}: {
  directoryOnly?: boolean;
  openRequirement?: string | undefined;
  autoRun?: boolean;
}) {
  const t = useTalent();
  const [requirement, setRequirement] = useState(openRequirement ?? t.requirements[0]?.id ?? "");
  const ran = useRef(false);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [search, setSearch] = useState("");
  const [insufficient, setInsufficient] = useState<string[]>([]);
  const directory: Candidate[] = demoCandidates.map((c) =>
    c.student_id === "lena"
      ? {
          ...c,
          evidence: [
            ...t.evidence.map((e) => ({
              skill_id: e.skill_id,
              level: e.level,
              domain: e.domain,
              date: e.date,
              challenge_title: e.challenge_title,
              visible: e.visible,
              evidence_level: "Verified" as const,
            })),
            ...linkedWorkEvidence(t.linkedWork),
          ],
        }
      : c,
  );
  const sharedWorkFor = (studentId: string) =>
    t.linkedWork.filter(
      (w) => w.visible && (w.student_id === studentId || (t.demo && studentId === "lena")),
    );
  const evidenceFor = (studentId: string) => {
    const demoCandidate = directory.find((c) => c.student_id === studentId);
    if (demoCandidate) return demoCandidate.evidence;
    return [
      ...t.evidence
        .filter((e) => e.student_id === studentId)
        .map((e) => ({
          skill_id: e.skill_id,
          level: e.level,
          domain: e.domain,
          date: e.date,
          challenge_title: e.challenge_title,
          visible: e.visible,
          evidence_level: "Verified" as const,
        })),
      ...linkedWorkEvidence(t.linkedWork.filter((w) => w.student_id === studentId)),
    ];
  };
  async function match() {
    const r = t.requirements.find((r) => r.id === requirement);
    if (!r) return;
    try {
      const candidates = directory.map(visibleCandidateInput);
      setResult(
        matchesSchema.parse(
          await t.runAi(
            "match-candidates",
            t.demo
              ? {
                  requirement: { title: r.title, description: r.description, skills: r.skills },
                  domain: companyDomain(r.company),
                  candidates,
                }
              : { requirement_id: r.id },
          ),
        ),
      );
    } catch {}
  }
  useEffect(() => {
    if (!autoRun || ran.current) return;
    ran.current = true;
    void match();
  });
  return (
    <>
      <div className="search-input mb-4">
        <Search />
        <input
          className="field"
          aria-label="Search competencies"
          placeholder="Filter by student, skill, or domain…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {!directoryOnly && (
        <div className="toolbar mb-6">
          <select
            aria-label="Select requirement"
            className="field flex-1"
            value={requirement}
            onChange={(e) => {
              setRequirement(e.target.value);
              setResult(null);
            }}
          >
            {t.requirements.map((r) => (
              <option key={r.id} value={r.id}>
                {r.company} — {r.title}
              </option>
            ))}
          </select>
          <Button
            disabled={t.busy || !requirement || (!t.demo && t.role !== "Admin")}
            onClick={match}
          >
            <Sparkles />
            Find evidence matches
          </Button>
        </div>
      )}
      {result ? (
        <>
          <div className="section-heading">
            <h2>{result.matches.length} candidate evidence summaries</h2>
            <span className="text-xs text-muted-foreground">Listed without ranking</span>
          </div>
          {result.matches
            .filter((m) => {
              const c = directory.find((c) => c.student_id === m.student_id);
              return `${c?.name ?? m.student_id} ${c?.domain ?? ""} ${m.explanation}`
                .toLowerCase()
                .includes(search.toLowerCase());
            })
            .map((m) => {
              const c = directory.find((c) => c.student_id === m.student_id);
              return (
                <div className="list-row" key={m.student_id}>
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="avatar">
                        {c?.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("") ?? "ST"}
                      </span>
                      <div>
                        <h3>{c?.name ?? "Student " + m.student_id.slice(0, 8)}</h3>
                        <p>{c?.domain ?? "University student"}</p>
                      </div>
                    </div>
                    <p>{m.explanation}</p>
                    <div className="candidate-evidence-list">
                      {sortCandidateEvidence(
                        evidenceFor(m.student_id).filter((e) => e.visible),
                      ).map((e) => (
                        <span
                          className="candidate-evidence"
                          key={`${e.skill_id}-${e.challenge_title}`}
                        >
                          {shortSkill(e.skill_id)}
                          <EvidenceBadge level={e.evidence_level ?? "Verified"} />
                        </span>
                      ))}
                    </div>
                    <div className="shared-work-summary">
                      {sharedWorkFor(m.student_id).map((w) => (
                        <span key={w.id}>
                          {w.title}
                          {w.type === "link" ? (
                            <span className="evidence-badge linked">Unverified link</span>
                          ) : (
                            <EvidenceBadge
                              level={w.review_status === "reviewed" ? "Reviewed" : "Linked"}
                            />
                          )}
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2 flex-wrap mt-3">
                      <Badge status={m.coverage}>
                        {m.coverage === "full"
                          ? "Full skill coverage"
                          : m.coverage === "partial"
                            ? "Partial skill coverage"
                            : "No visible coverage"}
                      </Badge>
                      {m.flags.map((f) => (
                        <Badge key={f} status="partial">
                          {f}
                        </Badge>
                      ))}
                      {insufficient.includes(m.student_id) && (
                        <Badge status="partial">Not sufficient for this opportunity</Badge>
                      )}
                    </div>
                    <AiWhy value={m.explanation} />
                  </div>
                  {t.role === "Company" && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={insufficient.includes(m.student_id)}
                      onClick={async () => {
                        if (!t.demo) {
                          const saved = await supabase.from("opportunity_notes").upsert(
                            {
                              owner_id: t.user?.id ?? "",
                              requirement_id: requirement,
                              student_id: m.student_id,
                              not_sufficient: true,
                            },
                            { onConflict: "owner_id,requirement_id,student_id" },
                          );
                          if (saved.error) {
                            toast.error(saved.error.message);
                            return;
                          }
                        }
                        setInsufficient((list) => [...list, m.student_id]);
                        t.addAudit("Evidence marked insufficient for opportunity", null, {
                          student: m.student_id,
                          requirement,
                        });
                        toast.success("Opportunity note saved. Student evidence is unchanged.");
                      }}
                    >
                      Not sufficient for this opportunity
                    </Button>
                  )}
                </div>
              );
            })}
          {result.missing_skills.length > 0 && (
            <div className="error-banner">
              No visible reviewed coverage: {result.missing_skills.map(skillName).join(", ")}.
              Untested students can still complete the open challenge.
            </div>
          )}
          <AiWhy value={result} />
        </>
      ) : (
        <>
          {(t.demo ? directory : [])
            .filter((c) =>
              `${c.name} ${c.domain} ${c.evidence.map((e) => skillName(e.skill_id)).join(" ")}`
                .toLowerCase()
                .includes(search.toLowerCase()),
            )
            .map((c) => (
              <div className="list-row" key={c.student_id}>
                <div className="flex items-center gap-4">
                  <span className="avatar">
                    {c.name
                      .split(" ")
                      .map((s) => s[0])
                      .join("")}
                  </span>
                  <div>
                    <h3>{c.name}</h3>
                    <p>{c.domain}</p>
                    <div className="skill-tags mt-3">
                      {sortCandidateEvidence(c.evidence.filter((e) => e.visible)).map((e) => (
                        <span key={`${e.skill_id}-${e.challenge_title}`} className="skill-tag">
                          {shortSkill(e.skill_id)}
                          <EvidenceBadge level={e.evidence_level ?? "Verified"} />
                        </span>
                      ))}
                    </div>
                    <div className="shared-work-summary">
                      {sharedWorkFor(c.student_id).map((w) => (
                        <span key={w.id}>
                          {w.title}
                          {w.type === "link" ? (
                            <span className="evidence-badge linked">Unverified link</span>
                          ) : (
                            <EvidenceBadge
                              level={w.review_status === "reviewed" ? "Reviewed" : "Linked"}
                            />
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <ShieldCheck size={13} />
                  Shared evidence only
                </span>
              </div>
            ))}
          {!t.demo && !directoryOnly && (
            <Empty
              title="Select a requirement to find shared evidence"
              description="Only administrators can request candidate matching for live accounts."
            />
          )}
        </>
      )}
      {t.error && (
        <div className="error-banner">
          {t.error}
          <Button variant="outline" size="sm" onClick={match}>
            <RefreshCw />
            Retry
          </Button>
        </div>
      )}
    </>
  );
}
export function AuditView() {
  const t = useTalent();
  const [tab, setTab] = useState<"audit" | "ai">("audit");
  return (
    <TalentLayout title="Audit log">
      <Heading title="Audit log" />
      <div className="toolbar">
        <Button variant={tab === "audit" ? "default" : "outline"} onClick={() => setTab("audit")}>
          <ScrollText />
          Human actions & approvals
        </Button>
        {t.role !== "Company" && (
          <Button variant={tab === "ai" ? "default" : "outline"} onClick={() => setTab("ai")}>
            <Sparkles />
            AI call logs
          </Button>
        )}
        <span className="text-xs text-muted-foreground ml-auto">
          {t.demo ? "Demo session history" : "Private account history"}
        </span>
      </div>
      {tab === "audit"
        ? t.audit.map((a) => (
            <div className="list-row" key={a.id}>
              <div className="w-full">
                <div className="flex items-center justify-between gap-4">
                  <h3>{a.action}</h3>
                  <Badge
                    status={
                      a.action.includes("validated") || a.action.includes("approved")
                        ? "success"
                        : ""
                    }
                  >
                    {a.action.startsWith("AI:") ? "AI-generated" : "Human action"}
                  </Badge>
                </div>
                <p>
                  {a.actor} · {new Date(a.date).toLocaleString("en-GB")}
                </p>
                <details className="why">
                  <summary>Original & edited versions</summary>
                  <div className="review-grid">
                    <div>
                      <strong>Original</strong>
                      <pre>{JSON.stringify(a.original, null, 2)}</pre>
                    </div>
                    <div>
                      <strong>Human-edited / approved</strong>
                      <pre>{JSON.stringify(a.edited, null, 2)}</pre>
                    </div>
                  </div>
                </details>
              </div>
            </div>
          ))
        : t.calls.map((c) => (
            <div className="list-row" key={c.id}>
              <div className="w-full">
                <div className="flex justify-between gap-3">
                  <h3>{c.endpoint}</h3>
                  <Badge status={c.status}>{c.status}</Badge>
                </div>
                <p>
                  {new Date(c.date).toLocaleString("en-GB")} · {c.duration} ms ·{" "}
                  {t.demo ? "Mock response" : "Server request"}
                </p>
                <details className="why">
                  <summary>Request & response</summary>
                  <pre>{JSON.stringify({ input: c.input, output: c.output }, null, 2)}</pre>
                </details>
              </div>
            </div>
          ))}
      {tab === "audit" && !t.audit.length && (
        <Empty title="No actions yet" description="Your approvals and changes will appear here." />
      )}
      {tab === "ai" && !t.calls.length && (
        <Empty
          title="No AI calls in this session"
          description="Extract skills, generate a challenge, assess a submission, or find matches to create a logged request."
        />
      )}
      <p className="table-note">
        <LockKeyhole />
        {t.demo
          ? "Demo interactions reset when the page is reloaded. Real account records are stored securely."
          : "AI request and response logs are visible only to administrators."}
      </p>
    </TalentLayout>
  );
}
export function DataProtectionView() {
  return (
    <TalentLayout title="Data protection">
      <Heading title="Data protection" />
      <div className="max-w-3xl">
        <div className="detail-section">
          <h2>What is stored</h2>
          <p>
            Account details, your competency profile, challenge submissions, reflection notes, AI
            suggestions, reviewer edits and approvals, and per-skill sharing preferences. Uploaded
            files are stored privately. All sample companies, students, and submissions in the demo
            are fictional.
          </p>
        </div>
        <div className="detail-section">
          <h2>Who can see what</h2>
          <ul>
            <li>
              <strong>You:</strong> your profile, submissions, validated results, and sharing
              controls.
            </li>
            <li>
              <strong>University reviewers:</strong> submissions and assessments needed for their
              human review.
            </li>
            <li>
              <strong>Companies:</strong> only competencies and linked items you have explicitly
              made visible, with their Verified, Reviewed, Linked, or Unverified link label. Never
              raw submissions, reflection notes, or private thesis files.
            </li>
            <li>
              <strong>Administrators:</strong> shared evidence for matching and AI request logs for
              oversight. Administrators do not receive raw submission access through the
              student-review screens.
            </li>
          </ul>
        </div>
        <div className="detail-section">
          <h2>Consent is granular and reversible</h2>
          <p>
            New competencies and linked items are private by default. You may share each challenge
            skill separately and each linked item on your competency profile. Companies cannot edit
            or delete your evidence. Disconnecting GitHub or ORCID removes its fetched records.
            Withdrawing consent stops future matching and visibility; it cannot retract information
            someone has already seen.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link to="/profile">
              <Eye />
              Manage my sharing
            </Link>
          </Button>
        </div>
        <div className="detail-section">
          <h2>AI use and human oversight</h2>
          <p>
            n8n processes AI requests through a secure server proxy. Suggestions are validated
            against defined schemas, labelled, and retained separately from human decisions.
            Matching uses only visible evidence and does not rank students. No overall assessment
            score, pass/fail, or automatic hiring decision is produced.
          </p>
        </div>
        <div className="detail-section">
          <h2>Retention & deletion</h2>
          <p>
            This is a prototype, not an approved university data-processing policy. Demo
            interactions are temporary. Stored account records remain until university
            administrators remove them. Production retention periods, deletion procedures, legal
            basis, and the university data protection contact must be agreed before real student
            data is used.
          </p>
        </div>
      </div>
    </TalentLayout>
  );
}
export function SettingsView() {
  const t = useTalent();
  const [name, setName] = useState(
    t.demo ? "Lena Fischer" : (t.account?.profile.display_name ?? ""),
  );
  const [domain, setDomain] = useState(
    t.demo ? "Computer science" : (t.account?.profile.domain ?? ""),
  );
  const [bio, setBio] = useState(
    t.demo ? "Interested in turning data into decisions." : (t.account?.profile.bio ?? ""),
  );
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const profile = t.demo ? t.demoProfile : t.account?.profile;
    if (profile) {
      setName(profile.display_name);
      setDomain(profile.domain);
      setBio(profile.bio);
    }
  }, [t.demo, t.account?.profile, t.demoProfile]);
  return (
    <TalentLayout title="Settings">
      <Heading title="Settings" />
      <section className="detail-section">
        <h2>Workspace</h2>
        <div className="form-actions">
          <Badge status={t.demo ? "partial" : "success"}>
            {t.demo ? "Demo workspace · Fictional data" : "Your private account"}
          </Badge>
          {t.user && t.demo ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                t.useAccount();
                toast.success("Your private account is now active");
              }}
            >
              Open my account <ArrowRight />
            </Button>
          ) : !t.user ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/auth">
                Sign in to your account <ArrowRight />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={t.resetDemo}>
              Return to demo
            </Button>
          )}
        </div>
        <p>
          Demo role switching never grants account permissions. New accounts start as students;
          university administrators assign company, reviewer, and administrator roles.
        </p>
      </section>
      <form
        className="form-grid detail-section"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            if (!t.demo && t.user) {
              const result = await supabase
                .from("profiles")
                .update({ display_name: name, domain, bio })
                .eq("id", t.user.id);
              if (result.error) throw new Error(result.error.message);
              await t.refresh();
            }
            if (t.demo) t.setDemoProfile({ display_name: name, domain, bio });
            toast.success(t.demo ? "Demo profile preview saved for this session" : "Profile saved");
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Profile could not be saved");
          } finally {
            setSaving(false);
          }
        }}
      >
        <h2>Profile information</h2>
        <label>
          Display name
          <input
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={100}
          />
        </label>
        <label>
          Study programme / domain
          <input
            className="field"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            required
            maxLength={150}
          />
        </label>
        <label>
          About you
          <textarea
            className="field"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={1000}
          />
        </label>
        <Button className="w-fit" disabled={saving} type="submit">
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </form>
      {t.role === "Admin" && (
        <section className="detail-section">
          <h2>AI response mode</h2>
          <div className="flex items-center gap-3 my-4">
            <Switch
              aria-label="Mock AI responses"
              checked={t.mockAi}
              onCheckedChange={async (mock_ai) => {
                if (!t.demo) {
                  const result = await supabase
                    .from("app_settings")
                    .update({ mock_ai })
                    .eq("id", "global");
                  if (result.error) {
                    toast.error(result.error.message);
                    return;
                  }
                }
                t.setMockAi(mock_ai);
                toast.success(
                  t.demo
                    ? "Demo always uses safe mock responses"
                    : mock_ai
                      ? "Mock responses enabled"
                      : "Live n8n requests enabled",
                );
              }}
            />
            <span className="text-xs">Mock AI responses {t.mockAi ? "on" : "off"}</span>
          </div>
          <p>
            {t.demo
              ? "The demo always returns synthetic responses. This switch previews the administrator setting."
              : "The server uses mock responses when MOCK_AI is true or this setting is enabled. Live mode requires N8N_BASE_URL and N8N_SECRET."}
          </p>
        </section>
      )}
    </TalentLayout>
  );
}
