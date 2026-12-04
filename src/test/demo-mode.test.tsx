import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TalentProvider, useTalent } from "@/components/talent-provider";
import { DemoBar, DemoButton } from "@/components/demo-mode";
import { storyIds, storySteps } from "@/lib/demo-story";
import type { TalentState } from "@/components/talent-provider";

vi.mock("@tanstack/react-router", () => ({
  useRouter: () => ({ invalidate: vi.fn(), navigate: vi.fn() }),
  useNavigate: () => vi.fn(async () => {}),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/ai-proxy.functions", async () => {
  const { mock, validateOutput } = await import("@/lib/ai-contracts");
  const demoAiProxy = async ({ data }: { data: { endpoint: never; input: never } }) =>
    validateOutput(data.endpoint, mock(data.endpoint, data.input), data.input);
  return { aiProxy: vi.fn(), demoAiProxy };
});
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getUser: async () => ({ data: { user: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));

afterEach(cleanup);

let state: TalentState;
function Spy() {
  state = useTalent();
  return null;
}

describe("Demo mode", () => {
  it("walks the whole story and resets", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TalentProvider>
          <Spy />
          <DemoButton />
          <DemoBar />
        </TalentProvider>
      </QueryClientProvider>,
    );
    const evidenceBefore = state.evidence.length;
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /demo mode/i }));
    });
    for (let step = 1; step < storySteps.length; step++) {
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Next" }));
      });
      await waitFor(() => expect(state.demoStep).toBe(step));
    }
    expect(state.role).toBe("Company");
    expect(state.requirements.map((r) => r.company)).toEqual(["MedSense Magdeburg"]);
    expect(state.evidence.every((e) => e.visible)).toBe(true);
    await act(async () => state.setRole("Student"));
    const submission = state.submissions.find((s) => s.id === storyIds.submission);
    expect(submission?.human).toBeTruthy();
    expect(state.evidence.length).toBeGreaterThan(evidenceBefore);
    expect(state.evidence.slice(0, 1).every((e) => !e.visible)).toBe(true);
    expect(state.linkedWork.find((w) => w.id === storyIds.sharedWork)?.visible).toBe(true);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /reset demo data/i }));
    });
    expect(state.submissions.some((s) => s.id === storyIds.submission)).toBe(false);
    expect(state.demoStep).toBeNull();
    expect(state.demoCompany).toBe("ElbeLogistik GmbH");
  });
});
