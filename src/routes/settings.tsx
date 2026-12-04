import { createFileRoute } from "@tanstack/react-router";
import { SettingsView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/settings")({
  head: () => meta("Settings", "Settings for the internal, human-reviewed OVGU Talent Pool."),
  component: SettingsView,
});
