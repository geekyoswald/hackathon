import { createFileRoute } from "@tanstack/react-router";
import { ReviewView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/review")({
  validateSearch: (search: Record<string, unknown>): { challenge?: string } =>
    typeof search["challenge"] === "string" ? { challenge: search["challenge"] } : {},
  head: () =>
    meta(
      "University review",
      "University review for the internal, human-reviewed OVGU Talent Pool.",
    ),
  component: ReviewPage,
});
function ReviewPage() {
  return <ReviewView openChallenge={Route.useSearch().challenge} />;
}
