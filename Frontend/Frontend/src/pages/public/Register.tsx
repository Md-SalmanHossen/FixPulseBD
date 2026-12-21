import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button, ErrorNote, Field, Input } from "@/components/ui";
import { ApiError, errorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/format";
import { AuthShell } from "./AuthShell";

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user && !busy) return <Navigate to={ROLE_HOME[user.role]} replace />;
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (form.name.trim().length < 2) local.name = "Enter your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) local.email = "Enter a valid email address";
    if (form.password.length < 8) local.password = "Use at least 8 characters";
    if (form.phone && !/^[0-9+\-\s]{6,20}$/.test(form.phone)) local.phone = "Enter a valid phone number";
    setErrors(local);
    if (Object.keys(local).length) return;

    setBusy(true);
    setFormError("");
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
      });
      toast.success("Account created");
      navigate("/app/repairs/new", { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors(err.fieldErrors());
      else setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle={
        <>
          Already have one?{" "}
          <Link to="/login" className="font-semibold text-board underline decoration-copper decoration-2 underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && <ErrorNote>{formError}</ErrorNote>}
        <Field label="Full name" htmlFor="name" error={errors.name}>
          <Input id="name" autoComplete="name" value={form.name} onChange={set("name")} invalid={!!errors.name} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <Input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} invalid={!!errors.email} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" htmlFor="phone" hint="Optional" error={errors.phone}>
            <Input id="phone" type="tel" autoComplete="tel" placeholder="01XXXXXXXXX" value={form.phone} onChange={set("phone")} invalid={!!errors.phone} />
          </Field>
          <Field label="Password" htmlFor="password" hint="At least 8 characters" error={errors.password}>
            <Input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} invalid={!!errors.password} />
          </Field>
        </div>
        <Field label="Home address" htmlFor="address" hint="Optional. We'll suggest it as your pickup address." error={errors.address}>
          <Input id="address" autoComplete="street-address" placeholder="House, road, area, city" value={form.address} onChange={set("address")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
