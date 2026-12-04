import { createFileRoute } from "@tanstack/react-router";
import { ReviewView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/review")({
  head: () =>
    meta(
      "University review",
      "University review for the internal, human-reviewed OVGU Talent Pool.",
    ),
  component: ReviewView,
});
