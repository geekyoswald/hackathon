import { createFileRoute } from "@tanstack/react-router";
import { SubmissionsView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/submissions")({
  head: () =>
    meta("My submissions", "My submissions for the internal, human-reviewed OVGU Talent Pool."),
  component: SubmissionsView,
});
