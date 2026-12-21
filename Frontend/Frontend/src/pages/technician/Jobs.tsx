import { ClipboardList } from "lucide-react";
import { useMemo, useState } from "react";
import { BookingRow } from "@/components/booking/bits";
import { EmptyState, ErrorNote, PageHeader, Segmented, Skeleton } from "@/components/ui";
import { useBookings } from "@/hooks/queries";
import { errorMessage } from "@/lib/api/client";
import type { BookingStatus } from "@/lib/api/types";
import { useUser } from "@/lib/auth";

const GROUPS: { value: string; label: string; statuses: BookingStatus[]; empty: string }[] = [
  { value: "diagnose", label: "To diagnose", statuses: ["DIAGNOSING"], empty: "No devices waiting for a diagnosis." },
  { value: "ready", label: "Ready to start", statuses: ["APPROVED"], empty: "No approved repairs waiting to start." },
  { value: "repair", label: "In repair", statuses: ["REPAIRING"], empty: "You have no repairs in progress." },
  { value: "waiting", label: "With customer", statuses: ["AWAITING_APPROVAL"], empty: "No estimates are waiting for an answer." },
  { value: "done", label: "Done", statuses: ["REPAIRED", "DELIVERY_ASSIGNED", "COMPLETED", "ESTIMATE_REJECTED"], empty: "Finished jobs will show here." },
];

export default function Jobs() {
  const user = useUser();
  const { data, isLoading, error } = useBookings({ limit: 100, sortBy: "createdAt", sortOrder: "desc" });
  const all = data?.items ?? [];
  const counts = useMemo(() => Object.fromEntries(GROUPS.map((g) => [g.value, all.filter((b) => g.statuses.includes(b.status)).length])), [all]);
  const [tab, setTab] = useState("diagnose");
  const group = GROUPS.find((g) => g.value === tab)!;
  const list = all.filter((b) => group.statuses.includes(b.status));

  return (
    <>
      <PageHeader
        title="My jobs"
        description="Devices assigned to you. Send a diagnosis, wait for the customer's approval, then repair."
      />
      <div className="mb-4">
        <Segmented label="Job stage" value={tab} onChange={setTab} options={GROUPS.map((g) => ({ value: g.value, label: g.label, count: counts[g.value] }))} />
      </div>
      {error && <ErrorNote>{errorMessage(error)}</ErrorNote>}
      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        {isLoading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}
          </div>
        ) : list.length === 0 ? (
          <EmptyState icon={<ClipboardList className="size-5" />} title="Nothing here" description={group.empty} />
        ) : (
          <ul className="divide-y divide-line">
            {list.map((b) => (
              <li key={b.id}>
                <BookingRow b={b} role={user.role} meta={`For ${b.customer?.name ?? "customer"}`} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
