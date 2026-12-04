import { createFileRoute } from "@tanstack/react-router";
import { SubmissionsView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/submissions")({
  head: () =>
    meta("My submissions", "My submissions on Talent Pool, with human-reviewed evidence."),
  component: SubmissionsView,
});
