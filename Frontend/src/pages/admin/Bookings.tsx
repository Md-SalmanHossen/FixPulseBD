import { ListChecks, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { DeviceIcon, StatusBadge, TrackingCode } from "@/components/booking/bits";
import { EmptyState, ErrorNote, Input, PageHeader, Pagination, Select, Skeleton } from "@/components/ui";
import { useBookings, useCategories } from "@/hooks/queries";
import { errorMessage } from "@/lib/api/client";
import type { BookingQuery } from "@/lib/api/services";
import type { BookingStatus } from "@/lib/api/types";
import { ALL_STATUSES, fmtDate, STATUS, timeAgo } from "@/lib/format";

export default function AdminBookings() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const categories = useCategories();
  const [search, setSearch] = useState(params.get("search") ?? "");

  const query: BookingQuery = {
    search: params.get("search") ?? undefined,
    status: (params.get("status") as BookingStatus) ?? undefined,
    categoryId: params.get("categoryId") ?? undefined,
    sortBy: (params.get("sortBy") as BookingQuery["sortBy"]) ?? "createdAt",
    sortOrder: (params.get("sortOrder") as "asc" | "desc") ?? "desc",
    page: Number(params.get("page") ?? 1),
    limit: 10,
  };
  const { data, isLoading, isFetching, error } = useBookings(query);

  const update = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in patch)) next.delete("page");
    setParams(next, { replace: true });
  };

  // Search as you type, with a short pause.
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("search") ?? "") !== search.trim()) update({ search: search.trim() || undefined });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <>
      <PageHeader title="Bookings" description="Every repair request. Open one to assign staff or a technician." />

      <div className="mb-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_1fr_1fr_1fr]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
          <Input aria-label="Search bookings" placeholder="Tracking code, brand or model" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select aria-label="Status" value={query.status ?? ""} onChange={(e) => update({ status: e.target.value || undefined })}>
          <option value="">All statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS[s].label}</option>
          ))}
        </Select>
        <Select aria-label="Device type" value={query.categoryId ?? ""} onChange={(e) => update({ categoryId: e.target.value || undefined })}>
          <option value="">All device types</option>
          {categories.data?.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
        <Select
          aria-label="Sort"
          value={`${query.sortBy}:${query.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(":");
            update({ sortBy, sortOrder });
          }}
        >
          <option value="createdAt:desc">Newest first</option>
          <option value="createdAt:asc">Oldest first</option>
          <option value="preferredPickupDate:asc">Pickup date, soonest</option>
          <option value="status:asc">Status</option>
        </Select>
      </div>

      {error && <ErrorNote>{errorMessage(error)}</ErrorNote>}

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        {isLoading ? (
          <div className="space-y-3 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !data?.items.length ? (
          <EmptyState icon={<ListChecks className="size-5" />} title="No bookings match" description="Try a different status or clear the search." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className={`w-full min-w-[760px] text-left text-[14px] transition-opacity ${isFetching ? "opacity-60" : ""}`}>
                <thead className="border-b border-line text-[12.5px] text-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Device</th>
                    <th className="px-3 py-3 font-semibold">Customer</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-3 py-3 font-semibold">Technician</th>
                    <th className="px-3 py-3 font-semibold">Pickup date</th>
                    <th className="px-5 py-3 font-semibold">Booked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.items.map((b) => (
                    <tr
                      key={b.id}
                      tabIndex={0}
                      onClick={() => navigate(`/app/bookings/${b.id}`)}
                      onKeyDown={(e) => e.key === "Enter" && navigate(`/app/bookings/${b.id}`)}
                      className="cursor-pointer hover:bg-paper/60 focus-visible:bg-paper"
                    >
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-board-100 text-board">
                            <DeviceIcon category={b.category?.name} className="size-[18px]" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{b.brand} {b.model}</span>
                            <TrackingCode code={b.trackingCode} className="text-[12px]" />
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="block">{b.customer?.name}</span>
                        <span className="text-[12.5px] text-muted">{b.customer?.phone}</span>
                      </td>
                      <td className="px-3 py-3"><StatusBadge status={b.status} /></td>
                      <td className="px-3 py-3 text-muted">{b.technician?.name ?? "—"}</td>
                      <td className="px-3 py-3 text-muted">{fmtDate(b.preferredPickupDate)}</td>
                      <td className="px-5 py-3 text-muted">{timeAgo(b.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={(p) => update({ page: String(p) })} />
          </>
        )}
      </div>
    </>
  );
}
