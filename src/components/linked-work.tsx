import { useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  FileText,
  Github,
  GraduationCap,
  Link2,
  LoaderCircle,
  LockKeyhole,
  Plus,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  Unplug,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { EvidenceBadge } from "@/components/evidence-badge";
import { TalentLayout } from "@/components/talent-layout";
import { useTalent } from "@/components/talent-provider";
import { supabase } from "@/integrations/supabase/client";
import { lookupDoi } from "@/lib/linked-work.functions";
import { fetchPublicRepos, fetchReadme, githubOAuthEnabled, type RepoWork } from "@/lib/github";
import { mockOrcidProvider } from "@/lib/orcid";
import {
  catalog,
  canPublish,
  initialLinkedWork,
  withoutConnectionWork,
  canRequestWorkReview,
  workSuggestionsSchema,
  type LinkedWork,
  type WorkSuggestion,
} from "@/lib/talent";
import type { Json } from "@/integrations/supabase/types";

const skillName = (id: string) => catalog.find((s) => s.id === id)?.name ?? id;
const githubPendingKey = "ovgu-github-connecting";
const today = () => new Date().toISOString().slice(0, 10);
function WorkEmpty({ title, description }: { title: string; description: string }) {
  return (
    <div className="empty">
      <FileText />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
function WorkHeading({ title, description }: { title: string; description?: string }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
    </div>
  );
}

type NewWork = Omit<
  LinkedWork,
  "id" | "created_at" | "visible" | "review_status" | "suggestions"
> & {
  id?: string;
};

export function useSetWorkSharing() {
  const t = useTalent();
  return async (work: LinkedWork, visible: boolean) => {
    if (!t.demo) {
      const result = await supabase.from("linked_work").update({ visible }).eq("id", work.id);
      if (result.error) {
        toast.error(result.error.message);
        return;
      }
    }
    t.setLinkedWork((list) => list.map((w) => (w.id === work.id ? { ...w, visible } : w)));
    t.addAudit(
      "Linked work sharing changed",
      { title: work.title, visible: work.visible },
      { title: work.title, visible },
    );
    toast.success(visible ? "Linked work shared" : "Linked work is private");
  };
}

export function LinkedWorkSection() {
  const t = useTalent();
  const doiLookup = useServerFn(lookupDoi);
  const setVisible = useSetWorkSharing();
  const [pending, setPending] = useState("");
  const [doi, setDoi] = useState("");
  const [plainLink, setPlainLink] = useState("");
  const [thesisOpen, setThesisOpen] = useState(false);
  const [thesisTitle, setThesisTitle] = useState("");
  const [supervisor, setSupervisor] = useState("");
  const [repository, setRepository] = useState("");
  const [pdf, setPdf] = useState<File | null>(null);
  const github = t.connections.find((c) => c.provider === "github");
  const repos = useQuery({
    queryKey: ["github-repos", github?.account_label],
    enabled: !t.demo && !!github,
    queryFn: () => fetchPublicRepos(github?.account_label ?? ""),
  });
  const repoOptions: RepoWork[] = t.demo
    ? initialLinkedWork.filter((w) => w.type === "repo")
    : (repos.data ?? []);
  const [failed, setFailed] = useState("");
  const orcid = t.connections.find((c) => c.provider === "orcid");

  async function saveWork(work: NewWork) {
    const id = work.id ?? crypto.randomUUID();
    if (!t.demo) {
      const saved = await supabase
        .from("linked_work")
        .insert({
          student_id: t.user?.id ?? "",
          ...(work.connection_id ? { connection_id: work.connection_id } : {}),
          type: work.type,
          external_id: work.external_id,
          title: work.title,
          description: work.description,
          url: work.url,
          metadata: work.metadata as NonNullable<Json>,
        })
        .select("id")
        .single();
      if (saved.error) throw new Error(saved.error.message);
      work.id = saved.data.id;
    }
    const complete: LinkedWork = {
      ...work,
      id: work.id ?? id,
      created_at: today(),
      visible: false,
      review_status: "none",
      suggestions: [],
    };
    t.setLinkedWork((list) => [complete, ...list.filter((w) => w.id !== complete.id)]);
    t.addAudit("Linked work added", null, {
      title: complete.title,
      type: complete.type,
      visible: false,
    });
    return complete;
  }

  async function saveGithubConnection(login: string, accountId: string) {
    const saved = await supabase
      .from("linked_connections")
      .insert({
        student_id: t.user?.id ?? "",
        provider: "github",
        account_label: login,
        external_account_id: accountId,
      })
      .select("id")
      .single();
    if (saved.error) throw new Error(saved.error.message);
    t.setConnections((list) => [
      ...list,
      { id: saved.data.id, provider: "github", account_label: login },
    ]);
    toast.success("GitHub connected. Choose which repositories to show.");
  }

  async function connectGithub() {
    if (t.demo) {
      t.setConnections((list) =>
        list.some((c) => c.provider === "github")
          ? list
          : [...list, { id: "demo-github", provider: "github", account_label: "lena-fischer" }],
      );
      toast.success("Demo GitHub connected. Choose which repositories to show.");
      return;
    }
    if (!githubOAuthEnabled || !t.user) return;
    try {
      const identity = t.user.identities?.find((i) => i.provider === "github");
      const login = identity?.identity_data?.["user_name"];
      if (identity && typeof login === "string") {
        await saveGithubConnection(login, identity.id);
        return;
      }
      sessionStorage.setItem(githubPendingKey, "1");
      const result = await supabase.auth.linkIdentity({
        provider: "github",
        options: { redirectTo: `${window.location.origin}/profile` },
      });
      if (result.error) throw new Error(result.error.message);
    } catch (error) {
      sessionStorage.removeItem(githubPendingKey);
      toast.error(error instanceof Error ? error.message : "GitHub connection failed.");
    }
  }

  // Finish the connection after returning from the GitHub consent screen.
  useEffect(() => {
    if (t.demo || !t.user || t.loading || github) return;
    if (!sessionStorage.getItem(githubPendingKey)) return;
    if (!t.user.identities?.some((i) => i.provider === "github")) return;
    sessionStorage.removeItem(githubPendingKey);
    void connectGithub();
  });

  async function connectOrcid() {
    if (!t.demo) return;
    const { orcidId } = await mockOrcidProvider.authorize();
    t.setConnections((list) =>
      list.some((c) => c.provider === "orcid")
        ? list
        : [...list, { id: "demo-orcid", provider: "orcid", account_label: orcidId }],
    );
    for (const work of await mockOrcidProvider.fetchWorks(orcidId))
      if (!t.linkedWork.some((w) => w.external_id === work.external_id))
        await saveWork({ ...work, connection_id: "demo-orcid" });
    toast.success("Mock ORCID connected and its demo works list fetched.");
  }

  async function disconnect(provider: "github" | "orcid") {
    const connection = t.connections.find((c) => c.provider === provider);
    if (!connection) return;
    setPending(`disconnect-${provider}`);
    try {
      if (!t.demo) {
        const result = await supabase.from("linked_connections").delete().eq("id", connection.id);
        if (result.error) throw new Error(result.error.message);
        if (provider === "github") {
          // Best effort: Supabase refuses to unlink the only sign-in identity.
          const identity = t.user?.identities?.find((i) => i.provider === "github");
          if (identity) await supabase.auth.unlinkIdentity(identity);
        }
      }
      t.setConnections((list) => list.filter((c) => c.id !== connection.id));
      t.setLinkedWork((list) => withoutConnectionWork(list, connection.id));
      t.addAudit("Linked account disconnected", { provider }, { fetched_data: "deleted" });
      toast.success(
        `${provider === "github" ? "GitHub" : "ORCID"} disconnected; fetched data removed.`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not disconnect this account.");
    } finally {
      setPending("");
    }
  }

  async function toggleRepo(source: RepoWork, selected: boolean) {
    const existing = t.linkedWork.find((w) => w.external_id === source.external_id);
    try {
      if (!selected && existing) {
        if (!t.demo) {
          const result = await supabase.from("linked_work").delete().eq("id", existing.id);
          if (result.error) throw new Error(result.error.message);
        }
        t.setLinkedWork((list) => list.filter((w) => w.id !== existing.id));
      } else if (selected && !existing && github) {
        const readme = t.demo ? source.metadata.readme : await fetchReadme(source.external_id);
        await saveWork({
          type: "repo",
          connection_id: github.id,
          external_id: source.external_id,
          title: source.title,
          description: source.description,
          url: source.url,
          metadata: { ...source.metadata, ...(readme ? { readme } : {}) },
        });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update this repository.");
    }
  }

  async function addDoi(event: FormEvent) {
    event.preventDefault();
    setPending("doi");
    try {
      const clean = doi.trim();
      const metadata = t.demo
        ? {
            title: "Learning-based anomaly detection for synthetic sensor streams",
            authors: ["Lena Fischer"],
            year: 2026,
            venue: "OVGU Research Notes (fictional demo)",
            abstract:
              "A mock OpenAlex record describing reproducible anomaly detection and its limitations.",
            url: `https://doi.org/${clean}`,
          }
        : await doiLookup({ data: { doi: clean } });
      await saveWork({
        type: "paper",
        external_id: clean,
        title: metadata.title,
        description: `${metadata.venue ?? "Publication"} · ${metadata.year ?? "Unknown year"}`,
        url: metadata.url,
        metadata: {
          authors: metadata.authors,
          ...(metadata.year ? { year: metadata.year } : {}),
          ...(metadata.venue ? { venue: metadata.venue } : {}),
          abstract: metadata.abstract,
          domain: "Research",
        },
      });
      setDoi("");
      toast.success("Paper added privately. You can now request skill suggestions.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "DOI lookup failed.");
    } finally {
      setPending("");
    }
  }

  async function addPlainLink(event: FormEvent) {
    event.preventDefault();
    setPending("link");
    try {
      const url = new URL(plainLink);
      if (url.protocol !== "https:") throw new Error("Use a secure HTTPS link.");
      await saveWork({
        type: "link",
        external_id: url.href,
        title: url.hostname.replace(/^www\./, ""),
        description: "Unverified link",
        url: url.href,
        metadata: {},
      });
      setPlainLink("");
      toast.success("Unverified link added privately.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Enter a valid HTTPS URL.");
    } finally {
      setPending("");
    }
  }

  async function addThesis(event: FormEvent) {
    event.preventDefault();
    if (!pdf) {
      toast.error("Choose a thesis PDF.");
      return;
    }
    if (pdf.type !== "application/pdf" || pdf.size > 20 * 1024 * 1024) {
      toast.error("Choose a PDF smaller than 20 MB.");
      return;
    }
    setPending("thesis");
    let filePath = "";
    try {
      if (!t.demo) {
        filePath = `${t.user?.id}/${crypto.randomUUID()}.pdf`;
        const upload = await supabase.storage.from("linked-work").upload(filePath, pdf, {
          contentType: "application/pdf",
          upsert: false,
        });
        if (upload.error) throw new Error(upload.error.message);
      }
      await saveWork({
        type: "thesis",
        external_id: crypto.randomUUID(),
        title: thesisTitle.trim(),
        description: `Supervisor: ${supervisor.trim()}`,
        url: repository.trim(),
        metadata: {
          supervisor: supervisor.trim(),
          university_repository: repository.trim(),
          ...(filePath ? { file_path: filePath } : {}),
          file_name: pdf.name,
          domain: "Research",
        },
      });
      setThesisTitle("");
      setSupervisor("");
      setRepository("");
      setPdf(null);
      setThesisOpen(false);
      toast.success("Thesis added privately.");
    } catch (error) {
      if (filePath) await supabase.storage.from("linked-work").remove([filePath]);
      toast.error(error instanceof Error ? error.message : "Thesis upload failed.");
    } finally {
      setPending("");
    }
  }

  async function suggestSkills(work: LinkedWork) {
    setPending(`suggest-${work.id}`);
    setFailed("");
    try {
      const result = workSuggestionsSchema.parse(
        await t.runAi(
          "suggest-skills-from-work",
          t.demo
            ? {
                type: work.type,
                title: work.title,
                description: work.description,
                readme_or_abstract:
                  work.metadata.readme ?? work.metadata.abstract ?? work.description,
                ...(work.metadata.languages ? { languages: work.metadata.languages } : {}),
                skill_catalog: catalog.map((s) => ({ id: s.id, name: s.name })),
              }
            : { work_id: work.id },
        ),
      );
      if (t.demo) {
        t.setLinkedWork((list) =>
          list.map((w) => {
            if (w.id !== work.id) return w;
            const kept = w.suggestions.filter((s) => s.status !== "suggested");
            const keptSkills = new Set(kept.map((s) => s.skill_id));
            return {
              ...w,
              suggestions: [
                ...kept,
                ...result.suggestions
                  .filter((s) => !keptSkills.has(s.skill_id))
                  .map((s, index) => ({
                    ...s,
                    id: `${w.id}-suggestion-${index}`,
                    status: "suggested" as const,
                  })),
              ],
            };
          }),
        );
      } else await t.refresh();
      toast.success("AI suggestions ready. Confirm only those supported by the work.");
    } catch {
      // The shared AI caller reports the error; keep a retry next to the item.
      setFailed(work.id);
    } finally {
      setPending("");
    }
  }

  async function confirm(work: LinkedWork, suggestion: WorkSuggestion) {
    if (!t.demo) {
      const result = await supabase
        .from("work_skill_suggestions")
        .update({ status: "confirmed" })
        .eq("id", suggestion.id)
        .eq("status", "suggested");
      if (result.error) {
        toast.error(result.error.message);
        return;
      }
    }
    t.setLinkedWork((list) =>
      list.map((w) =>
        w.id === work.id
          ? {
              ...w,
              suggestions: w.suggestions.map((s) =>
                s.id === suggestion.id ? { ...s, status: "confirmed" } : s,
              ),
            }
          : w,
      ),
    );
    toast.success(`${skillName(suggestion.skill_id)} added as Linked evidence.`);
  }

  async function removeSuggestion(work: LinkedWork, suggestion: WorkSuggestion) {
    if (!t.demo) {
      const result = await supabase.from("work_skill_suggestions").delete().eq("id", suggestion.id);
      if (result.error) {
        toast.error(result.error.message);
        return;
      }
    }
    t.setLinkedWork((list) =>
      list.map((w) =>
        w.id === work.id
          ? { ...w, suggestions: w.suggestions.filter((s) => s.id !== suggestion.id) }
          : w,
      ),
    );
  }

  async function requestReview(work: LinkedWork) {
    if (!t.demo) {
      const result = await supabase.rpc("request_work_review", { _work_id: work.id });
      if (result.error) {
        toast.error(result.error.message);
        return;
      }
    }
    t.setLinkedWork((list) =>
      list.map((w) => (w.id === work.id ? { ...w, review_status: "requested" } : w)),
    );
    t.addAudit("Linked work review requested", null, { title: work.title });
    toast.success("Sent to the university review queue.");
  }

  async function viewThesis(work: LinkedWork) {
    const path = work.metadata.file_path;
    if (!path || t.demo) return;
    const result = await supabase.storage.from("linked-work").createSignedUrl(path, 60);
    if (result.error) {
      toast.error(result.error.message);
      return;
    }
    window.open(result.data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <section className="linked-work-section" aria-labelledby="linked-work-title">
      <div className="section-heading">
        <div>
          <h2 id="linked-work-title">Linked work</h2>
          <p>
            External work is separate from challenge-verified evidence and private until you share
            it.
          </p>
        </div>
      </div>

      <div className="connection-list">
        <ConnectionRow
          icon={<Github />}
          name="GitHub"
          account={github?.account_label}
          note={
            t.demo
              ? "Demo connection · select public repositories"
              : githubOAuthEnabled
                ? "GitHub sign-in · public repositories only"
                : "GitHub OAuth is not configured yet"
          }
          connected={!!github}
          disabled={!t.demo && !githubOAuthEnabled}
          busy={pending === "disconnect-github"}
          onConnect={() => void connectGithub()}
          onDisconnect={() => void disconnect("github")}
        />
        <ConnectionRow
          icon={<GraduationCap />}
          name="ORCID"
          account={orcid?.account_label}
          note={
            t.demo
              ? "Mock OAuth and works list for this demo"
              : "ORCID mock connection is available in the demo"
          }
          connected={!!orcid}
          disabled={!t.demo}
          busy={pending === "disconnect-orcid"}
          onConnect={() => void connectOrcid()}
          onDisconnect={() => void disconnect("orcid")}
        />
      </div>

      {github && (
        <div className="repo-picker">
          <h3>Repositories shown on your profile</h3>
          {repos.isFetching && <p className="repo-note">Loading public repositories…</p>}
          {repos.error && (
            <div className="error-banner">
              {repos.error.message}
              <Button variant="outline" size="sm" onClick={() => void repos.refetch()}>
                <RefreshCw /> Retry
              </Button>
            </div>
          )}
          {repoOptions.map((repo) => {
            const selected = t.linkedWork.some((w) => w.external_id === repo.external_id);
            return (
              <label key={repo.external_id}>
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={(event) => void toggleRepo(repo, event.target.checked)}
                />
                <span>
                  <strong>{repo.title}</strong>
                  <small>{repo.description}</small>
                </span>
                <span className="repo-stats">
                  {repo.metadata.languages?.join(" · ")} · <Star size={12} /> {repo.metadata.stars}{" "}
                  · Last commit {repo.metadata.last_commit}
                </span>
              </label>
            );
          })}
        </div>
      )}

      <div className="linked-work-add">
        <form onSubmit={addDoi}>
          <label htmlFor="doi-input">Paper by DOI</label>
          <div>
            <input
              id="doi-input"
              className="field"
              required
              placeholder="10.1234/example"
              value={doi}
              onChange={(event) => setDoi(event.target.value)}
            />
            <Button variant="outline" disabled={pending === "doi"}>
              {pending === "doi" ? <LoaderCircle className="animate-spin" /> : <Plus />}
              Fetch OpenAlex metadata
            </Button>
          </div>
        </form>
        <form onSubmit={addPlainLink}>
          <label htmlFor="plain-link-input">Google Scholar, LinkedIn or portfolio</label>
          <div>
            <input
              id="plain-link-input"
              className="field"
              type="url"
              required
              placeholder="https://…"
              value={plainLink}
              onChange={(event) => setPlainLink(event.target.value)}
            />
            <Button variant="outline" disabled={pending === "link"}>
              <Link2 /> Add unverified link
            </Button>
          </div>
        </form>
        <Button variant="outline" onClick={() => setThesisOpen((open) => !open)}>
          <Upload /> Add thesis PDF
        </Button>
      </div>

      {thesisOpen && (
        <form className="thesis-form" onSubmit={addThesis}>
          <label>
            Thesis title
            <input
              className="field"
              required
              maxLength={300}
              value={thesisTitle}
              onChange={(e) => setThesisTitle(e.target.value)}
            />
          </label>
          <label>
            Supervisor
            <input
              className="field"
              required
              maxLength={200}
              value={supervisor}
              onChange={(e) => setSupervisor(e.target.value)}
            />
          </label>
          <label>
            University repository link
            <input
              className="field"
              type="url"
              required
              value={repository}
              onChange={(e) => setRepository(e.target.value)}
            />
          </label>
          <label>
            PDF (maximum 20 MB)
            <input
              className="field"
              type="file"
              accept="application/pdf"
              required
              onChange={(e) => setPdf(e.target.files?.[0] ?? null)}
            />
          </label>
          <Button disabled={pending === "thesis"}>
            {pending === "thesis" ? <LoaderCircle className="animate-spin" /> : <Upload />} Add
            thesis privately
          </Button>
        </form>
      )}

      <div className="linked-work-list">
        {t.linkedWork.map((work) => (
          <article className="linked-work-card" key={work.id}>
            <div className="linked-work-card-head">
              <div>
                <div className="linked-work-type">
                  {work.type === "repo" ? (
                    <Github />
                  ) : work.type === "link" ? (
                    <Link2 />
                  ) : (
                    <FileText />
                  )}
                  {work.type === "repo"
                    ? "Repository"
                    : work.type === "paper"
                      ? "Paper"
                      : work.type === "thesis"
                        ? "Thesis"
                        : "External link"}
                  {work.type === "link" ? (
                    <span className="evidence-badge linked">Unverified link</span>
                  ) : (
                    <EvidenceBadge
                      level={work.review_status === "reviewed" ? "Reviewed" : "Linked"}
                    />
                  )}
                  {work.review_status === "requested" && (
                    <span className="badge warning">Review requested</span>
                  )}
                </div>
                <h3>{work.title}</h3>
                <p>{work.description}</p>
              </div>
              <label className="skill-chip-share">
                <Switch
                  aria-label={`Share ${work.title}`}
                  checked={work.visible}
                  onCheckedChange={(visible) => void setVisible(work, visible)}
                />
                {work.visible ? "Shared" : "Private"}
              </label>
            </div>
            <div className="linked-work-meta">
              {work.metadata.authors && <span>{work.metadata.authors.join(", ")}</span>}
              {work.metadata.year && <span>{work.metadata.year}</span>}
              {work.metadata.venue && <span>{work.metadata.venue}</span>}
              {work.metadata.languages && <span>{work.metadata.languages.join(" · ")}</span>}
              {work.metadata.stars !== undefined && (
                <span>
                  <Star size={12} /> {work.metadata.stars}
                </span>
              )}
              {work.metadata.last_commit && <span>Last commit {work.metadata.last_commit}</span>}
              {work.metadata.supervisor && <span>Supervisor: {work.metadata.supervisor}</span>}
              {work.metadata.file_name && <span>{work.metadata.file_name}</span>}
            </div>
            <div className="linked-work-links">
              {work.url && (
                <a href={work.url} target="_blank" rel="noreferrer" className="card-link">
                  Open source <ExternalLink size={13} />
                </a>
              )}
              {work.metadata.file_path && !t.demo && (
                <Button variant="ghost" size="sm" onClick={() => void viewThesis(work)}>
                  <LockKeyhole /> View private PDF
                </Button>
              )}
            </div>

            {work.type !== "link" && (
              <div className="work-suggestions">
                <div className="work-suggestions-head">
                  <div className="ai-note">
                    <Sparkles /> AI-suggested from linked work
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pending === `suggest-${work.id}` || t.busy}
                    onClick={() => void suggestSkills(work)}
                  >
                    {pending === `suggest-${work.id}` ? (
                      <LoaderCircle className="animate-spin" />
                    ) : (
                      <Sparkles />
                    )}
                    {work.suggestions.length ? "Refresh suggestions" : "Suggest skills"}
                  </Button>
                </div>
                {failed === work.id && (
                  <div className="error-banner">
                    Skill suggestions failed.
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={t.busy}
                      onClick={() => void suggestSkills(work)}
                    >
                      <RefreshCw /> Retry
                    </Button>
                  </div>
                )}
                {work.suggestions.map((suggestion) => (
                  <div className="work-suggestion" key={suggestion.id}>
                    <div>
                      <div className="work-suggestion-title">
                        <strong>{skillName(suggestion.skill_id)}</strong>
                        <span>
                          {suggestion.level} · {suggestion.confidence} confidence
                        </span>
                        {suggestion.status !== "suggested" && (
                          <EvidenceBadge
                            level={suggestion.status === "reviewed" ? "Reviewed" : "Linked"}
                          />
                        )}
                      </div>
                      <p>{suggestion.evidence}</p>
                      {suggestion.reviewer_name && (
                        <small>Reviewed by {suggestion.reviewer_name}</small>
                      )}
                    </div>
                    {suggestion.status === "suggested" ? (
                      <div className="work-suggestion-actions">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void confirm(work, suggestion)}
                        >
                          <Check /> Confirm
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove ${skillName(suggestion.skill_id)} suggestion`}
                          onClick={() => void removeSuggestion(work, suggestion)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    ) : suggestion.status === "confirmed" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void removeSuggestion(work, suggestion)}
                      >
                        Remove
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">Reviewer confirmed</span>
                    )}
                  </div>
                ))}
                {canRequestWorkReview(work) && (
                  <Button variant="outline" size="sm" onClick={() => void requestReview(work)}>
                    <GraduationCap /> Request review
                  </Button>
                )}
              </div>
            )}
          </article>
        ))}
        {!t.linkedWork.length && (
          <WorkEmpty
            title="No linked work"
            description="Connect a source or add a DOI, thesis or unverified link above."
          />
        )}
      </div>
    </section>
  );
}

function ConnectionRow({
  icon,
  name,
  account,
  note,
  connected,
  disabled,
  busy,
  onConnect,
  onDisconnect,
}: {
  icon: React.ReactNode;
  name: string;
  account: string | undefined;
  note: string;
  connected: boolean;
  disabled: boolean;
  busy: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  return (
    <div className="connection-row">
      <span className="connection-icon">{icon}</span>
      <div>
        <strong>{name}</strong>
        <p>{account ? `${account} · ${note}` : note}</p>
      </div>
      {connected ? (
        <Button variant="ghost" size="sm" disabled={busy} onClick={onDisconnect}>
          {busy ? <LoaderCircle className="animate-spin" /> : <Unplug />} Disconnect
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          title={disabled ? note : undefined}
          onClick={onConnect}
        >
          <Plus /> Connect {name}
        </Button>
      )}
    </div>
  );
}

export function WorkReviewDetailView({ id }: { id: string }) {
  const t = useTalent();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const work = t.linkedWork.find((w) => w.id === id);
  if (!work)
    return (
      <TalentLayout title="Review linked work" allow={["University Reviewer"]}>
        <WorkEmpty
          title="Linked work not found"
          description="It may have been removed, or you do not have access to it."
        />
      </TalentLayout>
    );
  const confirmed = work.suggestions.filter((s) => s.status === "confirmed");
  const done = work.review_status === "reviewed";
  const eligible = canPublish(t.role);

  async function approve() {
    if (!work || !eligible || done) return;
    setSaving(true);
    try {
      if (!t.demo) {
        const result = await supabase.rpc("review_linked_work", { _work_id: work.id });
        if (result.error) throw new Error(result.error.message);
        await t.refresh();
      } else {
        t.setLinkedWork((list) =>
          list.map((w) =>
            w.id === work.id
              ? {
                  ...w,
                  review_status: "reviewed",
                  reviewer_name: "Dr. Anna Weber",
                  suggestions: w.suggestions.map((s) =>
                    s.status === "confirmed"
                      ? { ...s, status: "reviewed", reviewer_name: "Dr. Anna Weber" }
                      : s,
                  ),
                }
              : w,
          ),
        );
        t.addAudit(
          "Linked work reviewed",
          { status: "Linked" },
          { title: work.title, status: "Reviewed" },
        );
      }
      toast.success("Linked work upgraded to Reviewed.");
      await navigate({ to: "/review" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Review failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <TalentLayout title="Review linked work" allow={["University Reviewer"]}>
      <Button asChild variant="ghost">
        <Link to="/review">
          <ArrowLeft /> Review queue
        </Link>
      </Button>
      <WorkHeading title={work.title} description="External work · reviewer confirmation" />
      <div className="review-grid review-detail">
        <section className="review-panel">
          <h2>Linked work</h2>
          <div className="detail-section">
            <EvidenceBadge level={done ? "Reviewed" : "Linked"} />
            <p>{work.description}</p>
            {work.metadata.abstract && <p>{work.metadata.abstract}</p>}
            {work.metadata.readme && <p>{work.metadata.readme}</p>}
            {work.metadata.supervisor && <p>Supervisor: {work.metadata.supervisor}</p>}
            {work.url && (
              <a href={work.url} target="_blank" rel="noreferrer" className="card-link">
                Open source <ExternalLink size={13} />
              </a>
            )}
          </div>
        </section>
        <section className="review-panel">
          <h2>Confirmed skill suggestions</h2>
          {confirmed.map((suggestion) => (
            <article className="criterion-card" key={suggestion.id}>
              <header>
                <strong>{skillName(suggestion.skill_id)}</strong>
                <EvidenceBadge level="Linked" />
              </header>
              <p>{suggestion.evidence}</p>
              <p className="criterion-meta">
                {suggestion.level} · AI confidence: {suggestion.confidence}
              </p>
            </article>
          ))}
          {!confirmed.length && !done && (
            <WorkEmpty
              title="No confirmed skills"
              description="The student must confirm at least one suggestion before review."
            />
          )}
          {done && (
            <WorkEmpty
              title="Already reviewed"
              description="A university reviewer has confirmed this external work."
            />
          )}
        </section>
      </div>
      <div className="review-bar">
        <span>
          {done
            ? "Already reviewed"
            : eligible
              ? `${confirmed.length} confirmed suggestions`
              : "Only a university reviewer can approve"}
        </span>
        <Button
          disabled={!eligible || done || !confirmed.length || saving}
          onClick={() => void approve()}
        >
          {saving ? <LoaderCircle className="animate-spin" /> : <GraduationCap />} Upgrade to
          Reviewed
        </Button>
      </div>
    </TalentLayout>
  );
}
