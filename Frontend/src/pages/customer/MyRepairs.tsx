import { AlertCircle, Plus, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { BookingRow } from "@/components/booking/bits";
import { Button, EmptyState, ErrorNote, PageHeader, Segmented, Skeleton } from "@/components/ui";
import { useBookings } from "@/hooks/queries";
import { errorMessage } from "@/lib/api/client";
import { useUser } from "@/lib/auth";
import { fmtShort } from "@/lib/format";

type Tab = "active" | "finished" | "all";

export default function MyRepairs() {
  const user = useUser();
  const [tab, setTab] = useState<Tab>("active");
  const { data, isLoading, error } = useBookings({ limit: 100, sortBy: "createdAt", sortOrder: "desc" });

  const all = data?.items ?? [];
  const finished = (s: string) => s === "COMPLETED" || s === "CANCELLED";
  const groups = useMemo(
    () => ({ active: all.filter((b) => !finished(b.status)), finished: all.filter((b) => finished(b.status)), all }),
    [all],
  );
  const waiting = all.filter((b) => b.status === "AWAITING_APPROVAL");

  return (
    <>
      <PageHeader
        title={`Hi ${user.name.split(" ")[0]}, here are your repairs`}
        description="Follow each device from pickup to delivery. You'll be asked to approve every estimate before work starts."
        actions={
          <Link to="/app/repairs/new">
            <Button icon={<Plus className="size-4" />}>Book a repair</Button>
          </Link>
        }
      />

      {waiting.map((b) => (
        <Link
          key={b.id}
          to={`/app/bookings/${b.id}`}
          className="mb-4 flex flex-wrap items-center gap-4 rounded-2xl border border-warn/30 bg-warn-50 px-5 py-4 transition-colors hover:border-warn/60"
        >
          <AlertCircle className="size-5 shrink-0 text-warn" />
          <p className="min-w-0 flex-1 text-[15px]">
            <span className="font-semibold">The estimate for your {b.brand} {b.model} is ready.</span>{" "}
            <span className="text-muted">Nothing will be repaired until you approve it.</span>
          </p>
          <Button size="sm" variant="primary">Review estimate</Button>
        </Link>
      ))}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Filter repairs"
          value={tab}
          onChange={setTab}
          options={[
            { value: "active", label: "In progress", count: groups.active.length },
            { value: "finished", label: "Finished", count: groups.finished.length },
            { value: "all", label: "All", count: groups.all.length },
          ]}
        />
        {all.length > 0 && <p className="text-[13px] text-muted">Last booked {fmtShort(all[0]?.createdAt)}</p>}
      </div>

      {error && <ErrorNote>{errorMessage(error)}</ErrorNote>}

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        {isLoading ? (
          <div className="space-y-px">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="size-11 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            ))}
          </div>
        ) : groups[tab].length === 0 ? (
          <EmptyState
            icon={<Wrench className="size-5" />}
            title={tab === "finished" ? "No finished repairs yet" : "Nothing in progress"}
            description="Book a repair and we'll collect the device from your door."
            action={
              <Link to="/app/repairs/new">
                <Button>Book a repair</Button>
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {groups[tab].map((b) => (
              <li key={b.id}>
                <BookingRow b={b} role={user.role} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
