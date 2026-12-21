import { useQuery } from "@tanstack/react-query";
import { PackageCheck } from "lucide-react";
import { useState } from "react";
import { ErrorNote, PageHeader, Segmented } from "@/components/ui";
import { qk } from "@/hooks/queries";
import { errorMessage } from "@/lib/api/client";
import { pickupsApi } from "@/lib/api/services";
import { PICKUP_STATUS } from "@/lib/format";
import { RunSheet } from "./RunSheet";

export default function Pickups() {
  const [tab, setTab] = useState<"open" | "done">("open");
  const q = useQuery({ queryKey: qk.pickups({ limit: 100 }), queryFn: () => pickupsApi.list({ limit: 100 }) });
  const all = q.data?.items ?? [];
  const open = all.filter((p) => p.status !== "COLLECTED");
  const done = all.filter((p) => p.status === "COLLECTED");
  const list = tab === "open" ? open : done;

  return (
    <>
      <PageHeader title="Pickups" description="Devices to collect from customers. Mark each one collected when it's in your hands." />
      <div className="mb-4">
        <Segmented
          label="Pickup status"
          value={tab}
          onChange={setTab}
          options={[
            { value: "open", label: "To collect", count: open.length },
            { value: "done", label: "Collected", count: done.length },
          ]}
        />
      </div>
      {q.error && <ErrorNote>{errorMessage(q.error)}</ErrorNote>}
      <RunSheet
        loading={q.isLoading}
        emptyIcon={<PackageCheck className="size-5" />}
        emptyTitle={tab === "open" ? "No pickups right now" : "Nothing collected yet"}
        emptyText={tab === "open" ? "New pickups appear here when the office assigns them to you." : "Collected devices will be listed here."}
        items={list.map((p) => ({
          id: p.id,
          booking: p.booking,
          status: PICKUP_STATUS[p.status],
          note: p.note,
          cta: p.status === "COLLECTED" ? "View booking" : "Open pickup",
        }))}
      />
    </>
  );
}
