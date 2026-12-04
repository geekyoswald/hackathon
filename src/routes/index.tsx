import { createFileRoute } from "@tanstack/react-router";
import { OverviewView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/")({
  head: () =>
    meta(
      "Your workspace",
      "Prove practical skills with university-reviewed challenges at OVGU Magdeburg.",
    ),
  component: OverviewView,
});
