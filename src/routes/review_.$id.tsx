import { createFileRoute } from "@tanstack/react-router";
import { ReviewDetailView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/review_/$id")({
  head: () =>
    meta("Review submission", "Review a student submission criterion by criterion."),
  component: ReviewDetailPage,
});
function ReviewDetailPage() {
  const { id } = Route.useParams();
  return <ReviewDetailView id={id} />;
}
