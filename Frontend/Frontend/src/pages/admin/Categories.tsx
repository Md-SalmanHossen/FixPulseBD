import { useState, type FormEvent } from "react";
import { DeviceIcon } from "@/components/booking/bits";
import { Button, Field, Input, PageHeader, Panel, Skeleton } from "@/components/ui";
import { useAction, useCategories } from "@/hooks/queries";
import { categoriesApi } from "@/lib/api/services";
import { fmtDate } from "@/lib/format";

export default function CategoriesPage() {
  const { data, isLoading } = useCategories();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const create = useAction(categoriesApi.create, (c) => `${c.name} added`);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return;
    create.mutate(
      { name: name.trim(), description: description.trim() || undefined },
      { onSuccess: () => { setName(""); setDescription(""); } },
    );
  }

  return (
    <>
      <PageHeader title="Device categories" description="Customers pick one of these when they book a repair." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="overflow-hidden rounded-2xl border border-line bg-card">
          {isLoading ? (
            <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : (
            <ul className="divide-y divide-line">
              {data?.map((c) => (
                <li key={c.id} className="flex items-center gap-4 px-5 py-4">
                  <span className="grid size-10 place-items-center rounded-xl bg-board-100 text-board">
                    <DeviceIcon category={c.name} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{c.name}</span>
                    <span className="text-[13.5px] text-muted">{c.description ?? "No description"}</span>
                  </span>
                  <span className="hidden text-[13px] text-faint sm:block">Added {fmtDate(c.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Panel title="Add a category" className="lg:self-start">
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Name" htmlFor="cat-name">
              <Input id="cat-name" placeholder="e.g. Smartwatch" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Description" htmlFor="cat-desc" hint="Optional, shown under the name">
              <Input id="cat-desc" placeholder="e.g. Smartwatches and fitness bands" value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            <Button type="submit" disabled={name.trim().length < 2} loading={create.isPending}>
              Add category
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
