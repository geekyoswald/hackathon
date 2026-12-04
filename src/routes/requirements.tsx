import { createFileRoute } from "@tanstack/react-router";
import { RequirementsView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/requirements")({
  validateSearch: (search: Record<string, unknown>): { new?: boolean; id?: string } => ({
    ...(search["new"] === true || search["new"] === "true" ? { new: true } : {}),
    ...(typeof search["id"] === "string" ? { id: search["id"] } : {}),
  }),
  head: () =>
    meta(
      "Company requirements",
      "Company requirements for the internal, human-reviewed OVGU Talent Pool.",
    ),
  component: RequirementsPage,
});
function RequirementsPage() {
  const search = Route.useSearch();
  return <RequirementsView startCreating={search.new === true} openId={search.id} />;
}
