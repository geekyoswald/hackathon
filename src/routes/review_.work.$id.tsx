import { createFileRoute } from "@tanstack/react-router";
import { WorkReviewDetailView } from "@/components/linked-work";
import { meta } from "@/lib/talent";

export const Route = createFileRoute("/review_/work/$id")({
  head: () =>
    meta("Review linked work", "Review student-confirmed skills from external linked work."),
  component: WorkReviewPage,
});

function WorkReviewPage() {
  const { id } = Route.useParams();
  return <WorkReviewDetailView id={id} />;
}
