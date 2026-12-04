import { useState, useEffect, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ArrowLeft, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useTalent } from "./talent-provider";
import lab from "@/assets/talent-lab.jpg.asset.json";
import { toast } from "sonner";
export function AuthView() {
  const t = useTalent();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "forgot") {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/reset-password",
        });
        if (result.error) throw result.error;
        setSent(true);
      } else if (mode === "signup") {
        const result = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: name } },
        });
        if (result.error) throw result.error;
        if (!result.data.session) {
          setSent(true);
        } else {
          t.useAccount();
          await navigate({ to: "/" });
        }
      } else {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
        toast.success("Signed in successfully");
        await navigate({ to: "/settings" });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin + "/settings",
    });
    if (result.error) {
      setError(result.error.message);
      setBusy(false);
      return;
    }
    if (!result.redirected) {
      await navigate({ to: "/settings" });
      setBusy(false);
    }
  }
  return (
    <div className="auth-layout">
      <section className="auth-brand">
        <img src={lab.url} alt="Students working on practical sensor challenges" />
        <div>
          <Link to="/" className="font-bold text-xl">
            OVGU TALENT POOL
          </Link>
        </div>
        <div>
          <h1>
            Your potential.
            <br />
            Proven in practice.
          </h1>
          <p>
            Otto von Guericke University Magdeburg
            <br />
            An internal, human-reviewed talent community.
          </p>
        </div>
        <div className="text-xs">University-managed · Student-controlled</div>
      </section>
      <section className="auth-form-area">
        <div>
          <Link to="/" className="card-link mb-8">
            <ArrowLeft />
            Back to demo
          </Link>
          {t.user ? (
            <>
              <h2>You’re signed in.</h2>
              <p>Open your private account to manage your own work and sharing preferences.</p>
              <Button
                onClick={() => {
                  t.useAccount();
                  navigate({ to: "/" });
                }}
              >
                Open my account <ArrowRight />
              </Button>
              <Button variant="outline" className="ml-3" onClick={t.logout}>
                Sign out
              </Button>
            </>
          ) : sent ? (
            <>
              <h2>Check your email.</h2>
              <p>
                {mode === "forgot"
                  ? "If an account exists for this address, a password reset link will arrive shortly."
                  : "Confirm your email using the link we sent before signing in."}
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSent(false);
                  setMode("login");
                }}
              >
                Return to sign in
              </Button>
            </>
          ) : (
            <>
              <h2>
                {mode === "signup"
                  ? "Join your university workspace."
                  : mode === "forgot"
                    ? "Reset your password."
                    : "Welcome to your next chapter."}
              </h2>
              <p>
                {mode === "signup"
                  ? "Create your student account. Other roles are assigned by the university."
                  : mode === "forgot"
                    ? "We’ll send a secure link to your email address."
                    : "Sign in to OVGU Talent Pool."}
              </p>
              {error && (
                <div role="alert" className="error-banner">
                  {error}
                </div>
              )}
              <form className="form-grid" onSubmit={submit}>
                {mode === "signup" && (
                  <label>
                    Display name
                    <input
                      className="field"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                )}
                <label>
                  Email address
                  <input
                    className="field"
                    type="email"
                    autoComplete="email"
                    placeholder="you@ovgu.de"
                    required
                    maxLength={255}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                {mode !== "forgot" && (
                  <label>
                    Password
                    <input
                      className="field"
                      type="password"
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      required
                      minLength={8}
                      maxLength={128}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </label>
                )}
                {mode === "login" && (
                  <Button
                    variant="link"
                    type="button"
                    className="justify-end p-0 text-xs"
                    onClick={() => setMode("forgot")}
                  >
                    Forgot password?
                  </Button>
                )}
                <Button disabled={busy} type="submit" className="w-full">
                  {busy ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
                  {mode === "signup"
                    ? "Create account"
                    : mode === "forgot"
                      ? "Send reset link"
                      : "Sign in"}
                </Button>
              </form>
              {mode !== "forgot" && (
                <>
                  <div className="auth-divider">or continue with</div>
                  <div className="grid gap-3">
                    <Button variant="outline" disabled={busy} onClick={() => social("google")}>
                      <GoogleMark />
                      Continue with Google
                    </Button>
                    <Button variant="outline" disabled={busy} onClick={() => social("lovable")}>
                      <LovableMark />
                      Continue with Lovable
                    </Button>
                  </div>
                </>
              )}
              <div className="mt-6 text-center">
                <Button
                  variant="link"
                  className="text-xs"
                  onClick={() => {
                    setMode(mode === "login" ? "signup" : "login");
                    setError("");
                  }}
                >
                  {mode === "login"
                    ? "New here? Create an account"
                    : "Already have an account? Sign in"}
                </Button>
              </div>
              <p className="text-center mt-5">
                Internal university platform · Not a public job portal
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
function GoogleMark() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}
export function ResetPasswordView() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [recovering, setRecovering] = useState(false);
  useEffect(() => {
    setRecovering(window.location.hash.includes("type=recovery"));
  }, []);
  return (
    <div className="auth-form-area min-h-screen bg-card">
      <div>
        <h2>{done ? "Your password is updated." : "Set a new password."}</h2>
        <p>
          {done
            ? "You can now sign in with your new password."
            : "Open this page using the secure link in your password reset email."}
        </p>
        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}
        {done ? (
          <Button asChild>
            <Link to="/auth">
              Sign in <ArrowRight />
            </Link>
          </Button>
        ) : (
          <form
            className="form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!recovering) {
                setError("Open the password recovery link from your email.");
                return;
              }
              if (password !== confirm) {
                setError("Passwords do not match.");
                return;
              }
              setBusy(true);
              const result = await supabase.auth.updateUser({ password });
              if (result.error) setError(result.error.message);
              else setDone(true);
              setBusy(false);
            }}
          >
            <label>
              New password
              <input
                type="password"
                className="field"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <label>
              Confirm password
              <input
                type="password"
                className="field"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
            <Button disabled={busy} type="submit">
              Update password
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
