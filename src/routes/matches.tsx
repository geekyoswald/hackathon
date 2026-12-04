import { createFileRoute } from "@tanstack/react-router";
import { MatchesView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/matches")({
  head: () =>
    meta(
      "Competency matching",
      "Competency matching for the internal, human-reviewed OVGU Talent Pool.",
    ),
  component: MatchesView,
});
