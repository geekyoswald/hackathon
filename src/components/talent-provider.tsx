import { useState, useEffect, type ReactNode } from "react";
import { TalentContext } from "./talent-context";
export { useTalent } from "./talent-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { aiProxy, demoAiProxy } from "@/lib/ai-proxy.functions";
import {
  initialChallenges,
  initialRequirements,
  initialEvidence,
  initialSubmissions,
  initialConnections,
  initialLinkedWork,
  assessmentSchema,
  challengeSchema,
  extractedSchema,
  matchesSchema,
  type Role,
  type Challenge,
  type Submission,
  type Evidence,
  type Requirement,
  type LinkedWork,
  type Audit,
  type AiCall,
  companyScope,
  demoCompanyName,
} from "@/lib/talent";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
const roleMap = {
  student: "Student",
  company: "Company",
  reviewer: "University Reviewer",
  admin: "Admin",
} as const;
const initialAudit: Audit[] = [
  {
    id: "a1",
    action: "Assessment validated",
    actor: "Dr. Anna Weber",
    date: "2026-11-24T10:20:00",
    original: initialSubmissions[0]?.ai,
    edited: initialSubmissions[0]?.human,
  },
  {
    id: "a2",
    action: "Challenge approved and published",
    actor: "Dr. Anna Weber",
    date: "2026-11-18T14:30:00",
    original: initialChallenges[0]?.original,
    edited: initialChallenges[0]?.content,
  },
];
const initialProfile = {
  display_name: "Lena Fischer",
  domain: "Computer science",
  bio: "Interested in turning data into decisions.",
};
function useTalentState() {
  const [role, setRole] = useState<Role>("Student");
  const [user, setUser] = useState<User | null>(null);
  const [demo, setDemo] = useState(true);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [challenges, setChallenges] = useState<Challenge[]>(initialChallenges);
  const [requirements, setRequirements] = useState<Requirement[]>(initialRequirements);
  const [evidence, setEvidence] = useState<Evidence[]>(initialEvidence);
  const [submissions, setSubmissions] = useState<Submission[]>(initialSubmissions);
  const [linkedWork, setLinkedWork] = useState<LinkedWork[]>(initialLinkedWork);
  const [connections, setConnections] = useState(initialConnections);
  const [audit, setAudit] = useState<Audit[]>(initialAudit);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const [calls, setCalls] = useState<AiCall[]>([]);
  const [mockAi, setMockAi] = useState(true);
  const [demoProfile, setDemoProfile] = useState(initialProfile);
  const queryClient = useQueryClient();
  const router = useRouter();
  const callReal = useServerFn(aiProxy);
  const callDemo = useServerFn(demoAiProxy);
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) {
        setUser(data.user);
        setReady(true);
        // Returning from GitHub consent: reopen the private account, not the demo.
        if (data.user && sessionStorage.getItem("ovgu-github-connecting")) setDemo(false);
      }
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        setUser(session?.user ?? null);
        router.invalidate();
        if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
      }
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [queryClient, router]);
  const account = useQuery({
    queryKey: ["talent-account", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return null;
      const [p, r] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      if (p.error) throw new Error(p.error.message);
      if (r.error) throw new Error(r.error.message);
      return { profile: p.data, roles: r.data.map((v) => roleMap[v.role]) };
    },
  });
  const real = useQuery({
    queryKey: ["talent-live", user?.id, demo],
    enabled: !!user && !demo,
    queryFn: async () => {
      const [c, s, e, r, a, l, setting, lc, lw, ws] = await Promise.all([
        supabase
          .from("challenges")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("submissions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("evidence")
          .select("*,skills(name)")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("requirements")
          .select("*,companies(name)")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("audit_events")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("ai_calls").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("app_settings").select("mock_ai").eq("id", "global").single(),
        supabase
          .from("linked_connections")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("linked_work")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("work_skill_suggestions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(500),
      ]);
      for (const v of [c, s, e, r, a, l, setting, lc, lw, ws])
        if (v.error) throw new Error(v.error.message);
      return {
        c: c.data ?? [],
        s: s.data ?? [],
        e: e.data ?? [],
        r: r.data ?? [],
        a: a.data ?? [],
        l: l.data ?? [],
        setting: setting.data,
        lc: lc.data ?? [],
        lw: lw.data ?? [],
        ws: ws.data ?? [],
      };
    },
  });
  useEffect(() => {
    if (demo || !real.data) return;
    const d = real.data;
    setChallenges(
      d.c.map((c) => ({
        id: c.id,
        title: c.title,
        company: c.company,
        description: c.description,
        domain: c.domain,
        type: c.type as Challenge["type"],
        hours: c.estimated_hours,
        deadline: c.deadline.slice(0, 10),
        status: c.status as Challenge["status"],
        ...(c.requirement_id ? { requirement_id: c.requirement_id } : {}),
        ...(c.owner_id ? { owner_id: c.owner_id } : {}),
        skills: c.skill_ids,
        content: challengeSchema.parse({
          ...(c.content as object),
          title: c.title,
          estimated_time_hours: c.estimated_hours,
        }),
        original: challengeSchema.safeParse(c.ai_original).success
          ? challengeSchema.parse(c.ai_original)
          : null,
      })),
    );
    setSubmissions(
      d.s
        .filter((s) => role !== "Student" || s.student_id === user?.id)
        .map((s) => ({
          id: s.id,
          challenge_id: s.challenge_id,
          student_name:
            s.student_id === user?.id ? (account.data?.profile.display_name ?? "You") : "Student",
          summary: s.summary,
          repo_url: s.repo_url ?? "",
          ...(s.file_path ? { file_path: s.file_path } : {}),
          reflection: s.reflection as Submission["reflection"],
          checkpoint_note: s.checkpoint_note,
          supervisor_observations: s.supervisor_observations,
          status: s.status,
          ai: s.ai_assessment ? assessmentSchema.parse(s.ai_assessment) : null,
          human: s.human_assessment ? assessmentSchema.parse(s.human_assessment) : null,
        })),
    );
    setEvidence(
      d.e
        .filter((e) => role !== "Student" || e.student_id === user?.id)
        .map((e) => ({
          id: e.id,
          student_id: e.student_id,
          skill_id: e.skill_id,
          name: e.skills?.name ?? e.skill_id,
          level: e.level,
          domain: e.domain,
          date: e.created_at.slice(0, 10),
          challenge_title: e.challenge_title,
          visible: e.visible,
          status: e.status,
          reviewer: "University reviewer",
        })),
    );
    setConnections(
      d.lc.map((c) => ({
        id: c.id,
        provider: c.provider as "github" | "orcid",
        account_label: c.account_label,
      })),
    );
    setLinkedWork(
      d.lw.map((w) => ({
        id: w.id,
        student_id: w.student_id,
        ...(w.connection_id ? { connection_id: w.connection_id } : {}),
        type: w.type as LinkedWork["type"],
        external_id: w.external_id,
        title: w.title,
        description: w.description,
        url: w.url,
        visible: w.visible,
        review_status: w.review_status as LinkedWork["review_status"],
        ...(w.review_status === "reviewed" ? { reviewer_name: "University reviewer" } : {}),
        created_at: w.created_at,
        metadata: w.metadata as LinkedWork["metadata"],
        suggestions: d.ws
          .filter((s) => s.work_id === w.id)
          .map((s) => ({
            id: s.id,
            skill_id: s.skill_id,
            level: s.level as "beginner" | "intermediate" | "advanced",
            evidence: s.evidence,
            confidence: s.confidence as "low" | "medium" | "high",
            status: s.status as "suggested" | "confirmed" | "reviewed",
            ...(s.status === "reviewed" ? { reviewer_name: "University reviewer" } : {}),
          })),
      })),
    );
    setRequirements(
      d.r.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        company: r.companies?.name ?? "Your company",
        skills: extractedSchema.parse({ skills: r.skills }).skills,
        status: r.status,
        ...(r.owner_id ? { owner_id: r.owner_id } : {}),
      })),
    );
    setAudit(
      d.a.map((a) => ({
        id: a.id,
        action: a.action,
        actor: a.actor_id === user?.id ? "You" : "University reviewer",
        date: a.created_at,
        original: a.original,
        edited: a.edited,
      })),
    );
    setCalls(
      d.l.map((l) => ({
        id: l.id,
        endpoint: l.endpoint,
        input: l.input,
        output: l.output,
        status: l.status,
        duration: l.duration_ms,
        date: l.created_at,
      })),
    );
    setMockAi(d.setting?.mock_ai ?? true);
  }, [real.data, demo, user?.id, account.data, role]);
  const resetDemo = () => {
    setDemo(true);
    setRole("Student");
    setChallenges(initialChallenges);
    setRequirements(initialRequirements);
    setEvidence(initialEvidence);
    setSubmissions(initialSubmissions);
    setLinkedWork(initialLinkedWork);
    setConnections(initialConnections);
    setAudit(initialAudit);
    setCalls([]);
    setError("");
    setDemoProfile(initialProfile);
  };
  const useAccount = () => {
    if (!user) {
      toast.error("Sign in to open your account.");
      return;
    }
    setDemo(false);
    setRole(account.data?.roles[0] ?? "Student");
    queryClient.invalidateQueries({ queryKey: ["talent-live"] });
  };
  const addAudit = (action: string, original: unknown, edited: unknown, actor?: string) =>
    setAudit((a) => [
      {
        id: crypto.randomUUID(),
        action,
        actor:
          actor ??
          (role === "University Reviewer"
            ? "Dr. Anna Weber"
            : role === "Company"
              ? "ElbeLogistik GmbH"
              : role === "Admin"
                ? "Martin Braun"
                : "Lena Fischer"),
        date: new Date().toISOString(),
        original,
        edited,
      },
      ...a,
    ]);
  const runAi = async (
    endpoint:
      | "extract-skills"
      | "generate-challenge"
      | "assess-submission"
      | "match-candidates"
      | "suggest-skills-from-work",
    input: Record<string, unknown>,
  ) => {
    setBusy(true);
    setError("");
    const start = Date.now();
    try {
      const result = await (demo ? callDemo : callReal)({ data: { endpoint, input } });
      setCalls((c) => [
        {
          id: crypto.randomUUID(),
          endpoint,
          input,
          output: result,
          status: "success",
          duration: Date.now() - start,
          date: new Date().toISOString(),
        },
        ...c,
      ]);
      addAudit(`AI: ${endpoint}`, input, result);
      return result;
    } catch (e) {
      const text = e instanceof Error ? e.message : "AI request failed. Please retry.";
      setError(text);
      setCalls((c) => [
        {
          id: crypto.randomUUID(),
          endpoint,
          input,
          output: null,
          status: "error",
          duration: Date.now() - start,
          date: new Date().toISOString(),
        },
        ...c,
      ]);
      toast.error(text);
      throw e;
    } finally {
      setBusy(false);
    }
  };
  const logout = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setUser(null);
    resetDemo();
    await router.navigate({ to: "/auth", replace: true });
  };
  // Companies only see their own requirements and challenges.
  const scope = { demo, userId: user?.id, demoCompany: demoCompanyName };
  const all = { challenges, requirements, submissions, evidence, linkedWork, audit };
  const visible = role === "Company" ? companyScope(all, scope) : all;
  return {
    role,
    setRole,
    user,
    demo,
    ready,
    busy,
    error,
    setError,
    challenges: visible.challenges,
    setChallenges,
    requirements: visible.requirements,
    setRequirements,
    evidence: visible.evidence,
    setEvidence,
    submissions: visible.submissions,
    setSubmissions,
    linkedWork: visible.linkedWork,
    setLinkedWork,
    connections: role === "Company" ? [] : connections,
    setConnections,
    audit: visible.audit,
    calls: role === "Company" ? [] : calls,
    mockAi,
    setMockAi,
    demoProfile,
    setDemoProfile,
    runAi,
    addAudit,
    logout,
    useAccount,
    resetDemo,
    demoStep,
    setDemoStep,
    account: account.data,
    refresh: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["talent-live"] }),
        queryClient.invalidateQueries({ queryKey: ["talent-account"] }),
      ]);
    },
    loading: real.isFetching,
    loadError: real.error?.message,
  };
}
export type TalentState = ReturnType<typeof useTalentState>;
export function TalentProvider({ children }: { children: ReactNode }) {
  const state = useTalentState();
  return <TalentContext.Provider value={state}>{children}</TalentContext.Provider>;
}
