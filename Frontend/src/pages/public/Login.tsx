import { ClipboardList, PackageCheck, ShieldCheck, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { Button, ErrorNote, Field, Input } from "@/components/ui";
import { ApiError, errorMessage, USE_MOCK } from "@/lib/api/client";
import { useAuth } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/format";
import { DEMO_ACCOUNTS } from "@/mock/seed";
import { AuthShell } from "./AuthShell";

const ROLE_ICON = { CUSTOMER: UserRound, TECHNICIAN: ClipboardList, STAFF: PackageCheck, ADMIN: ShieldCheck } as const;
const ROLE_NAME = { CUSTOMER: "Customer", TECHNICIAN: "Technician", STAFF: "Pickup staff", ADMIN: "Admin" } as const;

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from;
  if (user && !busy) return <Navigate to={from ?? ROLE_HOME[user.role]} replace />;

  async function signIn(e: string, p: string, key: string) {
    setBusy(key);
    setErrors({});
    setFormError("");
    try {
      const u = await login(e, p);
      navigate(from && from.startsWith("/app") ? from : ROLE_HOME[u.role], { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors(err.fieldErrors());
      else setFormError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    signIn(email, password, "form");
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle={
        <>
          New to FixPulse?{" "}
          <Link to="/register" className="font-semibold text-board underline decoration-copper decoration-2 underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && <ErrorNote>{formError}</ErrorNote>}
        <Field label="Email" htmlFor="email" error={errors.email}>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} invalid={!!errors.email} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password}>
          <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} invalid={!!errors.password} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy === "form"}>
          Sign in
        </Button>
      </form>

      {USE_MOCK && (
        <div className="mt-10">
          <div className="flex items-center gap-3 text-[13px] text-muted">
            <span className="h-px flex-1 bg-line" />
            Or try a demo account
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {DEMO_ACCOUNTS.map((a) => {
              const Icon = ROLE_ICON[a.role];
              return (
                <button
                  key={a.role}
                  type="button"
                  disabled={!!busy}
                  onClick={() => signIn(a.email, a.password, a.role)}
                  className="group flex items-center gap-3 rounded-xl border border-line bg-card p-3 text-left transition-colors hover:border-board disabled:opacity-60"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-board-100 text-board transition-colors group-hover:bg-board group-hover:text-copper">
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-semibold">{busy === a.role ? "Signing in…" : ROLE_NAME[a.role]}</span>
                    <span className="block truncate text-[12.5px] text-muted">{a.name}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </AuthShell>
  );
}
