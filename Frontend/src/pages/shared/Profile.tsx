import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Avatar, Button, Field, Input, PageHeader, Panel } from "@/components/ui";
import { ApiError, errorMessage } from "@/lib/api/client";
import { authApi } from "@/lib/api/services";
import { useAuth, useUser } from "@/lib/auth";
import { fmtDate, ROLE_LABEL } from "@/lib/format";

export default function Profile() {
  const user = useUser();
  const { setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone ?? "", address: user.address ?? "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: authApi.updateMe,
    onSuccess: (u) => {
      setUser(u);
      toast.success("Profile saved");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const change = useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => {
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      toast.success("Password changed");
    },
    onError: (e) => {
      if (e instanceof ApiError && e.details.length) setPwErrors(e.fieldErrors());
      else setPwErrors({ currentPassword: errorMessage(e) });
    },
  });

  function onSave(e: FormEvent) {
    e.preventDefault();
    save.mutate({ name: form.name.trim(), phone: form.phone.trim() || undefined, address: form.address.trim() || undefined });
  }
  function onChangePw(e: FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!pw.currentPassword) err.currentPassword = "Enter your current password";
    if (pw.newPassword.length < 8) err.newPassword = "Use at least 8 characters";
    else if (pw.newPassword === pw.currentPassword) err.newPassword = "Choose a password you haven't used here";
    if (pw.confirm !== pw.newPassword) err.confirm = "The two passwords don't match";
    setPwErrors(err);
    if (!Object.keys(err).length) change.mutate({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
  }

  return (
    <>
      <PageHeader title="Profile" />
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={user.name} size={60} className="bg-board text-copper" />
        <div>
          <p className="font-semicond text-xl font-bold">{user.name}</p>
          <p className="text-[14px] text-muted">
            {ROLE_LABEL[user.role]} account, {user.email}. Joined {fmtDate(user.createdAt)}.
          </p>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Your details">
          <form onSubmit={onSave} className="space-y-4">
            <Field label="Full name" htmlFor="p-name">
              <Input id="p-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Phone" htmlFor="p-phone">
              <Input id="p-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Address" htmlFor="p-address" hint={user.role === "CUSTOMER" ? "Used as the default pickup address" : undefined}>
              <Input id="p-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </Field>
            <Button type="submit" loading={save.isPending} disabled={form.name.trim().length < 2}>
              Save details
            </Button>
          </form>
        </Panel>
        <Panel title="Change password">
          <form onSubmit={onChangePw} className="space-y-4" noValidate>
            <Field label="Current password" htmlFor="cur" error={pwErrors.currentPassword}>
              <Input id="cur" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} invalid={!!pwErrors.currentPassword} />
            </Field>
            <Field label="New password" htmlFor="new" hint="At least 8 characters" error={pwErrors.newPassword}>
              <Input id="new" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} invalid={!!pwErrors.newPassword} />
            </Field>
            <Field label="Repeat new password" htmlFor="confirm" error={pwErrors.confirm}>
              <Input id="confirm" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} invalid={!!pwErrors.confirm} />
            </Field>
            <Button type="submit" variant="secondary" loading={change.isPending}>
              Change password
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
