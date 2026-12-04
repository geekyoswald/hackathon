import { createFileRoute } from "@tanstack/react-router";
import { AuthView } from "@/components/talent-auth";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/auth")({
  head: () => meta("Sign in", "Sign in for the internal, human-reviewed OVGU Talent Pool."),
  component: AuthView,
});
