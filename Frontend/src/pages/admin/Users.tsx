import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { clsx } from "clsx";
import { Search, UserPlus, Users as UsersIcon } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Avatar, Badge, Button, EmptyState, ErrorNote, Field, Input, Modal, PageHeader, Pagination, Segmented, Select, Skeleton } from "@/components/ui";
import { qk, useAction } from "@/hooks/queries";
import { ApiError, errorMessage } from "@/lib/api/client";
import { usersApi } from "@/lib/api/services";
import type { Role, User } from "@/lib/api/types";
import { useUser } from "@/lib/auth";
import { fmtDate, ROLE_LABEL } from "@/lib/format";

type RoleTab = Role | "ALL";

export default function UsersPage() {
  const me = useUser();
  const [role, setRole] = useState<RoleTab>("ALL");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const params = { role: role === "ALL" ? undefined : role, search: debounced || undefined, page, limit: 10 };
  const q = useQuery({ queryKey: qk.users(params), queryFn: () => usersApi.list(params), placeholderData: keepPreviousData });
  const update = useAction((v: { id: string; body: Parameters<typeof usersApi.update>[1] }) => usersApi.update(v.id, v.body), "User updated");

  return (
    <>
      <PageHeader
        title="Users"
        description="Customers sign up themselves. Create accounts for admins, technicians and pickup staff here."
        actions={<Button icon={<UserPlus className="size-4" />} onClick={() => setCreating(true)}>Add team member</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          label="Role"
          value={role}
          onChange={(v) => {
            setRole(v);
            setPage(1);
          }}
          options={[
            { value: "ALL", label: "Everyone" },
            { value: "CUSTOMER", label: "Customers" },
            { value: "TECHNICIAN", label: "Technicians" },
            { value: "STAFF", label: "Staff" },
            { value: "ADMIN", label: "Admins" },
          ]}
        />
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
          <Input aria-label="Search users" placeholder="Name, email or phone" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {q.error && <ErrorNote>{errorMessage(q.error)}</ErrorNote>}
      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        {q.isLoading ? (
          <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !q.data?.items.length ? (
          <EmptyState icon={<UsersIcon className="size-5" />} title="No users found" description="Try another role or search." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[14px]">
                <thead className="border-b border-line text-[12.5px] text-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Name</th>
                    <th className="px-3 py-3 font-semibold">Phone</th>
                    <th className="px-3 py-3 font-semibold">Role</th>
                    <th className="px-3 py-3 font-semibold">Joined</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {q.data.items.map((u: User) => {
                    const self = u.id === me.id;
                    return (
                      <tr key={u.id} className={clsx(!u.isActive && "text-muted")}>
                        <td className="px-5 py-3">
                          <span className="flex items-center gap-3">
                            <Avatar name={u.name} size={34} className={!u.isActive ? "opacity-50" : ""} />
                            <span className="min-w-0">
                              <span className="block font-semibold">{u.name}{self && <span className="font-normal text-muted"> (you)</span>}</span>
                              <span className="text-[12.5px] text-muted">{u.email}</span>
                            </span>
                          </span>
                        </td>
                        <td className="px-3 py-3">{u.phone ?? "—"}</td>
                        <td className="px-3 py-3">
                          {u.role === "CUSTOMER" || self ? (
                            ROLE_LABEL[u.role]
                          ) : (
                            <Select
                              aria-label={`Role for ${u.name}`}
                              className="h-8 w-[170px] text-[13.5px]"
                              value={u.role}
                              onChange={(e) => update.mutate({ id: u.id, body: { role: e.target.value as Role } })}
                            >
                              <option value="TECHNICIAN">Technician</option>
                              <option value="STAFF">Pickup & delivery</option>
                              <option value="ADMIN">Admin</option>
                            </Select>
                          )}
                        </td>
                        <td className="px-3 py-3 text-muted">{fmtDate(u.createdAt)}</td>
                        <td className="px-3 py-3">
                          <Badge tone={u.isActive ? "ok" : "neutral"}>{u.isActive ? "Active" : "Deactivated"}</Badge>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {!self && (
                            <Button size="sm" variant={u.isActive ? "danger" : "secondary"} onClick={() => update.mutate({ id: u.id, body: { isActive: !u.isActive } })}>
                              {u.isActive ? "Deactivate" : "Reactivate"}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={q.data.meta.page} totalPages={q.data.meta.totalPages} total={q.data.meta.total} onPage={setPage} />
          </>
        )}
      </div>

      <CreateUser open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

function CreateUser({ open, onClose }: { open: boolean; onClose: () => void }) {
  const blank = { name: "", email: "", phone: "", password: "", role: "TECHNICIAN" as "ADMIN" | "TECHNICIAN" | "STAFF" };
  const [f, setF] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useAction(usersApi.create, (u) => `${u.name} can now sign in`);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await create.mutateAsync({ ...f, phone: f.phone || undefined });
      setF(blank);
      setErrors({});
      onClose();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.details.length ? err.fieldErrors() : { email: err.message });
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add a team member" description="They can sign in straight away with this email and password.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Role" htmlFor="nu-role">
          <Select id="nu-role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as typeof f.role })}>
            <option value="TECHNICIAN">Technician</option>
            <option value="STAFF">Pickup & delivery staff</option>
            <option value="ADMIN">Admin</option>
          </Select>
        </Field>
        <Field label="Full name" htmlFor="nu-name" error={errors.name}>
          <Input id="nu-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} invalid={!!errors.name} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="nu-email" error={errors.email}>
            <Input id="nu-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} invalid={!!errors.email} />
          </Field>
          <Field label="Phone" htmlFor="nu-phone" hint="Optional">
            <Input id="nu-phone" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          </Field>
        </div>
        <Field label="Temporary password" htmlFor="nu-pw" hint="At least 8 characters. Ask them to change it." error={errors.password}>
          <Input id="nu-pw" type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} invalid={!!errors.password} />
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={create.isPending}>Create account</Button>
        </div>
      </form>
    </Modal>
  );
}
