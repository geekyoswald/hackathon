import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TalentProvider, useTalent } from "@/components/talent-provider";
import { useTalent as useSharedTalent } from "@/components/talent-context";

vi.mock("@tanstack/react-router", () => ({
  useRouter: () => ({ invalidate: vi.fn(), navigate: vi.fn() }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/ai-proxy.functions", () => ({ aiProxy: vi.fn(), demoAiProxy: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getUser: async () => ({ data: { user: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));

afterEach(cleanup);

function Consumer() {
  const state = useTalent();
  const shared = useSharedTalent();
  return <div>{state === shared && state.ready ? `${state.role} workspace ready` : "Loading"}</div>;
}

describe("Talent provider", () => {
  it("shares the same context between the provider and workspace consumers", async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <TalentProvider><Consumer /></TalentProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByText("Student workspace ready")).toBeInTheDocument();
  });

  it("keeps the compatibility hook identical to the stable context hook", () => {
    expect(useTalent).toBe(useSharedTalent);
  });
});
describe("Talent context identity", () => {
  it("stays the same when the context module is loaded a second time", async () => {
    const first = await import("@/components/talent-context");
    vi.resetModules();
    const second = await import("@/components/talent-context");
    expect(second).not.toBe(first);
    expect(second.TalentContext).toBe(first.TalentContext);
  });
});
