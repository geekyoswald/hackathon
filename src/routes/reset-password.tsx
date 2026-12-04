import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordView } from "@/components/talent-auth";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    meta("Reset password", "Reset password on Talent Pool, with human-reviewed evidence."),
  component: ResetPasswordView,
});
