import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordView } from "@/components/talent-auth";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    meta("Reset password", "Reset password for the internal, human-reviewed OVGU Talent Pool."),
  component: ResetPasswordView,
});
