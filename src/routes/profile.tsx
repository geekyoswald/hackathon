import { createFileRoute } from "@tanstack/react-router";
import { ProfileView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/profile")({
  head: () =>
    meta(
      "Competency profile",
      "Competency profile for the internal, human-reviewed OVGU Talent Pool.",
    ),
  component: ProfileView,
});
