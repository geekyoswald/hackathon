import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Compass,
  Files,
  UserRound,
  ShieldCheck,
  ScrollText,
  Settings,
  LogOut,
  ChevronDown,
  Menu,
  X,
  LoaderCircle,
  BriefcaseBusiness,
  UsersRound,
  Search,
  Handshake,
  LogIn,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useTalent } from "./talent-provider";
import { DemoBar, DemoButton } from "./demo-mode";
import { demoCompanyName, type Role } from "@/lib/talent";
export function BrandMark() {
  return <Handshake className="brand-mark" aria-hidden="true" />;
}
const navStudent = [
  { to: "/" as const, label: "Overview", icon: LayoutDashboard },
  { to: "/challenges" as const, label: "Explore challenges", icon: Compass },
  { to: "/submissions" as const, label: "My submissions", icon: Files },
  { to: "/profile" as const, label: "My competency profile", icon: UserRound },
];
export function TalentLayout({
  children,
  title,
  allow,
}: {
  children: ReactNode;
  title: string;
  allow?: Role[];
}) {
  const t = useTalent();
  const location = useLocation();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const name = t.demo
    ? t.role === "Student"
      ? "Lena Fischer"
      : t.demoCompany
    : (t.account?.profile.display_name ?? "Your account");
  const nav =
    t.role === "Student"
      ? navStudent
      : [
          navStudent[0],
          { to: "/requirements" as const, label: "My requirements", icon: BriefcaseBusiness },
          { to: "/review" as const, label: "Review", icon: ShieldCheck },
          { to: "/challenges" as const, label: "Challenges", icon: Compass },
          { to: "/matches" as const, label: "Find evidence", icon: UsersRound },
        ];
  const allRoles: Role[] = ["Student", "Company"];
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? "open" : ""}`}>
        <Link to="/" className="brand" onClick={() => setMenu(false)}>
          <BrandMark />
          <div className="brand-name">
            TALENT<span>POOL</span>
          </div>
        </Link>
        <div className="nav-label">
          {t.role === "Student" ? "Your workspace" : "Company workspace"}
        </div>
        <nav>
          {nav
            .filter((n) => n !== undefined)
            .map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className={`nav-link ${location.pathname === n.to ? "active" : ""}`}
                onClick={() => setMenu(false)}
              >
                <n.icon />
                {n.label}
                {n.to === "/submissions" && t.role === "Student" && t.submissions.length > 0 && (
                  <span className="nav-count">{t.submissions.length}</span>
                )}
              </Link>
            ))}
        </nav>
        <nav className="mt-7">
          <Link
            to="/audit"
            className={`nav-link ${location.pathname === "/audit" ? "active" : ""}`}
            onClick={() => setMenu(false)}
          >
            <ScrollText />
            Audit log
          </Link>
          <Link
            to="/data-protection"
            className={`nav-link ${location.pathname === "/data-protection" ? "active" : ""}`}
            onClick={() => setMenu(false)}
          >
            <ShieldCheck />
            Data protection
          </Link>
        </nav>
      </aside>
      <main className="app-main">
        <header className="topbar">
          <Button
            variant="ghost"
            size="icon"
            className="mobile-menu"
            aria-label={menu ? "Close menu" : "Open menu"}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </Button>
          <div className="topbar-title">{title}</div>
          <div className="topbar-tools">
            {t.demo && <span className="demo-tag">DEMO WORKSPACE</span>}
            <DemoButton />
            <label className="role-select">
              <span>Viewing as</span>
              <select
                aria-label="Viewing as"
                value={t.role}
                onChange={(e) => {
                  t.setRole(e.target.value as Role);
                  t.setDemoCompany(demoCompanyName);
                  void navigate({ to: "/" });
                }}
              >
                {(t.demo ? allRoles : (t.account?.roles ?? ["Student"])).map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger className="profile-brief" aria-label="Account menu">
                <span className="avatar">
                  {name
                    .split(" ")
                    .map((s) => s[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <div>
                  <strong>{name}</strong>
                  <span>{t.demo ? "Demo " + t.role : t.role}</span>
                </div>
                <ChevronDown size={12} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {t.role === "Student" && (
                  <DropdownMenuItem asChild>
                    <Link to="/profile">
                      <UserRound />
                      My profile
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link to="/settings">
                    <Settings />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {t.user ? (
                  <DropdownMenuItem onSelect={() => void t.logout()}>
                    <LogOut />
                    Sign out
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem asChild>
                    <Link to="/auth">
                      <LogIn />
                      Sign in
                    </Link>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <div className={`page ${t.demo && t.demoStep !== null ? "with-demo-bar" : ""}`}>
          {t.loadError && (
            <div className="error-banner">
              {t.loadError}
              <Button variant="outline" size="sm" onClick={() => t.refresh()}>
                Retry
              </Button>
            </div>
          )}
          {!allow || allow.includes(t.role) ? (
            children
          ) : (
            <div className="empty">
              <ShieldCheck />
              <h3>Not available for this role</h3>
              <p>
                This page is not part of the {t.role} workspace.{" "}
                <Link to="/" className="card-link">
                  Go to overview
                </Link>
              </p>
            </div>
          )}
          <footer className="app-footer">
            <div>
              <span>{t.demo ? "Prototype · All data is fictional" : "Private workspace"}</span>
              <Link to="/data-protection">Privacy & consent</Link>
            </div>
          </footer>
        </div>
      </main>
      <DemoBar />
      {t.busy && (
        <div className="loading-bar" role="status">
          <LoaderCircle />
          AI is working… <span className="opacity-70">This may take up to 60 seconds.</span>
        </div>
      )}
    </div>
  );
}
