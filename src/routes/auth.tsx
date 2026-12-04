import { createFileRoute } from "@tanstack/react-router";
import { AuthView } from "@/components/talent-auth";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/auth")({
  head: () => meta("Sign in", "Sign in on Talent Pool, with human-reviewed evidence."),
  component: AuthView,
});
