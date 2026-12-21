import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { DeviceIcon, TrackingCode } from "@/components/booking/bits";
import { Badge, EmptyState, ErrorNote, PageHeader, Pagination, Segmented, Skeleton } from "@/components/ui";
import { qk } from "@/hooks/queries";
import { errorMessage } from "@/lib/api/client";
import { invoicesApi } from "@/lib/api/services";
import type { PaymentStatus } from "@/lib/api/types";
import { useUser } from "@/lib/auth";
import { fmtDate, money, PAYMENT_METHOD } from "@/lib/format";

export default function Invoices() {
  const user = useUser();
  const [status, setStatus] = useState<PaymentStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const params = { paymentStatus: status === "ALL" ? undefined : status, page, limit: 10 };
  const q = useQuery({ queryKey: qk.invoices(params), queryFn: () => invoicesApi.list(params) });
  const admin = user.role === "ADMIN";

  return (
    <>
      <PageHeader
        title="Invoices"
        description={admin ? "Every invoice created when a repair is completed. Payments are recorded by delivery staff or an admin." : "An invoice is created when your repair is finished. The amount is always the estimate you approved."}
      />
      <div className="mb-4">
        <Segmented
          label="Payment status"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          options={[
            { value: "ALL", label: "All" },
            { value: "UNPAID", label: "Unpaid" },
            { value: "PAID", label: "Paid" },
          ]}
        />
      </div>
      {q.error && <ErrorNote>{errorMessage(q.error)}</ErrorNote>}
      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        {q.isLoading ? (
          <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !q.data?.items.length ? (
          <EmptyState icon={<FileText className="size-5" />} title="No invoices" description="Invoices appear here once a repair is completed." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[14px]">
                <thead className="border-b border-line text-[12.5px] text-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Invoice</th>
                    <th className="px-3 py-3 font-semibold">Device</th>
                    {admin && <th className="px-3 py-3 font-semibold">Customer</th>}
                    <th className="px-3 py-3 font-semibold">Created</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {q.data.items.map((inv) => (
                    <tr key={inv.id} className="hover:bg-paper/60">
                      <td className="px-5 py-3.5">
                        <Link to={`/app/bookings/${inv.bookingId}`} className="font-semicond tnum font-bold hover:underline">
                          {inv.invoiceNumber}
                        </Link>
                        {inv.booking && <TrackingCode code={inv.booking.trackingCode} className="block text-[12px]" />}
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="flex items-center gap-2">
                          <DeviceIcon category={inv.booking?.category?.name} className="size-4 text-muted" />
                          {inv.booking?.brand} {inv.booking?.model}
                        </span>
                      </td>
                      {admin && <td className="px-3 py-3.5">{inv.booking?.customer?.name}</td>}
                      <td className="px-3 py-3.5 text-muted">{fmtDate(inv.createdAt)}</td>
                      <td className="px-3 py-3.5">
                        {inv.paymentStatus === "PAID" ? (
                          <Badge tone="ok">Paid{inv.paymentMethod ? `, ${PAYMENT_METHOD[inv.paymentMethod]}` : ""}</Badge>
                        ) : (
                          <Badge tone="attention">Unpaid</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-cond tnum text-[18px] font-extrabold">{money(inv.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={q.data.meta.page} totalPages={q.data.meta.totalPages} total={q.data.meta.total} onPage={setPage} />
          </>
        )}
      </div>
    </>
  );
}
