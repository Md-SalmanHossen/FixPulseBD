import { useQuery } from "@tanstack/react-query";
import { Truck } from "lucide-react";
import { useState } from "react";
import { ErrorNote, PageHeader, Segmented } from "@/components/ui";
import { qk } from "@/hooks/queries";
import { errorMessage } from "@/lib/api/client";
import { deliveriesApi } from "@/lib/api/services";
import { DELIVERY_STATUS } from "@/lib/format";
import { RunSheet } from "./RunSheet";

export default function Deliveries() {
  const [tab, setTab] = useState<"open" | "done">("open");
  const q = useQuery({ queryKey: qk.deliveries({ limit: 100 }), queryFn: () => deliveriesApi.list({ limit: 100 }) });
  const all = q.data?.items ?? [];
  const open = all.filter((d) => d.status !== "DELIVERED");
  const done = all.filter((d) => d.status === "DELIVERED");
  const list = tab === "open" ? open : done;

  return (
    <>
      <PageHeader title="Deliveries" description="Devices to return to customers. Collect payment if there's an unpaid invoice, then confirm delivery." />
      <div className="mb-4">
        <Segmented
          label="Delivery status"
          value={tab}
          onChange={setTab}
          options={[
            { value: "open", label: "To deliver", count: open.length },
            { value: "done", label: "Delivered", count: done.length },
          ]}
        />
      </div>
      {q.error && <ErrorNote>{errorMessage(q.error)}</ErrorNote>}
      <RunSheet
        loading={q.isLoading}
        emptyIcon={<Truck className="size-5" />}
        emptyTitle={tab === "open" ? "No deliveries right now" : "Nothing delivered yet"}
        emptyText={tab === "open" ? "Repaired devices appear here when the office assigns them to you." : "Completed deliveries will be listed here."}
        items={list.map((d) => ({
          id: d.id,
          booking: d.booking,
          status: DELIVERY_STATUS[d.status],
          note: d.note,
          cta: d.status === "DELIVERED" ? "View booking" : "Open delivery",
        }))}
      />
    </>
  );
}
