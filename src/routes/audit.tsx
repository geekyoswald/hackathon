import { createFileRoute } from "@tanstack/react-router";
import { AuditView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/audit")({
  head: () => meta("Audit log", "Audit log on Talent Pool, with human-reviewed evidence."),
  component: AuditView,
});
