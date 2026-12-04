import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { ChallengesView } from "@/components/talent-views";
import { meta } from "@/lib/talent";
export const Route = createFileRoute("/challenges")({
  head: () =>
    meta("Explore challenges", "Explore challenges on Talent Pool, with human-reviewed evidence."),
  component: Page,
});
function Page() {
  const location = useLocation();
  return (
    <>
      {location.pathname === "/challenges" && <ChallengesView />}
      <Outlet />
    </>
  );
}
