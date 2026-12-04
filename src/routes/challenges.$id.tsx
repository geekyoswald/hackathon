import { createFileRoute } from "@tanstack/react-router";
import { ChallengeDetailView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/challenges/$id")({
  head: () =>
    meta(
      "Challenge details",
      "Practical challenge context, deliverables and human-reviewed evaluation criteria.",
    ),
  component: Page,
});
function Page() {
  const { id } = Route.useParams();
  return <ChallengeDetailView id={id} />;
}
