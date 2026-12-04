import { createFileRoute } from "@tanstack/react-router";
import { MatchesView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/matches")({
  validateSearch: (search: Record<string, unknown>): { requirement?: string; run?: boolean } => ({
    ...(typeof search["requirement"] === "string" ? { requirement: search["requirement"] } : {}),
    ...(search["run"] === true || search["run"] === "true" ? { run: true } : {}),
  }),
  head: () =>
    meta(
      "Competency matching",
      "Competency matching for the internal, human-reviewed OVGU Talent Pool.",
    ),
  component: MatchesPage,
});
function MatchesPage() {
  const search = Route.useSearch();
  return <MatchesView openRequirement={search.requirement} autoRun={search.run === true} />;
}
