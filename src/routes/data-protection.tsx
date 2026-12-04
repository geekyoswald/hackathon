import { createFileRoute } from "@tanstack/react-router";
import { DataProtectionView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/data-protection")({
  head: () =>
    meta("Data protection", "Data protection on Talent Pool, with human-reviewed evidence."),
  component: DataProtectionView,
});
