import { useQueries, useQuery } from "@tanstack/react-query";
import { clsx } from "clsx";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { BookingRow } from "@/components/booking/bits";
import { PageHeader, Panel, Skeleton } from "@/components/ui";
import { useBookings } from "@/hooks/queries";
import { bookingsApi, invoicesApi, reviewsApi } from "@/lib/api/services";
import type { BookingStatus } from "@/lib/api/types";
import { useUser } from "@/lib/auth";
import { STATUS } from "@/lib/format";

const PIPELINE: BookingStatus[] = [
  "PENDING",
  "PICKUP_ASSIGNED",
  "DEVICE_COLLECTED",
  "DIAGNOSING",
  "AWAITING_APPROVAL",
  "APPROVED",
  "REPAIRING",
  "REPAIRED",
  "DELIVERY_ASSIGNED",
  "COMPLETED",
  "ESTIMATE_REJECTED",
  "CANCELLED",
];

export default function Overview() {
  const user = useUser();
  // One small request per status; meta.total gives the count. Works the same on the real API.
  const counts = useQueries({
    queries: PIPELINE.map((s) => ({
      queryKey: ["counts", "booking", s],
      queryFn: () => bookingsApi.list({ status: s, limit: 1 }).then((r) => r.meta.total),
    })),
  });
  const unpaid = useQuery({ queryKey: ["counts", "unpaid"], queryFn: () => invoicesApi.list({ paymentStatus: "UNPAID", limit: 1 }).then((r) => r.meta.total) });
  const reviews = useQuery({ queryKey: ["counts", "reviews"], queryFn: () => reviewsApi.list({ status: "PENDING", limit: 1 }).then((r) => r.meta.total) });
  const recent = useBookings({ limit: 5, sortBy: "createdAt", sortOrder: "desc" });

  const c = Object.fromEntries(PIPELINE.map((s, i) => [s, counts[i].data])) as Record<BookingStatus, number | undefined>;
  const loading = counts.some((q) => q.isLoading);
  const max = Math.max(1, ...PIPELINE.map((s) => c[s] ?? 0));
  const total = PIPELINE.reduce((sum, s) => sum + (c[s] ?? 0), 0);

  const queue = [
    { n: c.PENDING, label: "Pickups to schedule", to: "/app/bookings?status=PENDING" },
    { n: c.DEVICE_COLLECTED, label: "Devices need a technician", to: "/app/bookings?status=DEVICE_COLLECTED" },
    { n: (c.REPAIRED ?? 0) + (c.ESTIMATE_REJECTED ?? 0), label: "Devices to send back", to: "/app/bookings?status=REPAIRED" },
    { n: reviews.data, label: "Reviews to check", to: "/app/reviews" },
    { n: unpaid.data, label: "Unpaid invoices", to: "/app/invoices" },
  ];

  return (
    <>
      <PageHeader title={`Good to see you, ${user.name.split(" ")[0]}`} description="What needs your attention, and where every repair is right now." />

      <h2 className="mb-3 font-semicond text-[17px] font-bold">Waiting for you</h2>
      <div className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-5">
        {queue.map((q) => (
          <Link
            key={q.label}
            to={q.to}
            className={clsx(
              "group flex flex-col justify-between rounded-2xl border p-4 transition-colors",
              q.n ? "border-board bg-board text-paper hover:bg-board-700" : "border-line bg-card text-ink hover:border-ink/30",
            )}
          >
            <span className="flex items-start justify-between">
              {q.n === undefined ? (
                <Skeleton className="h-10 w-10" />
              ) : (
                <span className={clsx("font-cond tnum text-[44px] leading-none font-black", q.n ? "text-copper" : "text-line")}>{q.n}</span>
              )}
              <ArrowUpRight className={clsx("size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5", q.n ? "text-paper/50" : "text-faint")} />
            </span>
            <span className={clsx("mt-4 text-[13.5px] leading-snug font-semibold", q.n ? "text-paper/85" : "text-muted")}>{q.label}</span>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title="Where every repair is" action={<span className="tnum text-[13px] text-muted">{total} bookings</span>}>
          <ul className="space-y-2.5">
            {PIPELINE.map((s) => {
              const n = c[s] ?? 0;
              return (
                <li key={s}>
                  <Link to={`/app/bookings?status=${s}`} className="group grid grid-cols-[150px_1fr_32px] items-center gap-3 text-[13.5px]">
                    <span className="truncate text-muted group-hover:text-ink">{STATUS[s].label}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-paper">
                      {!loading && (
                        <motion.span
                          className={clsx(
                            "block h-full rounded-full",
                            STATUS[s].tone === "attention" ? "bg-warn" : STATUS[s].tone === "bad" ? "bg-bad/70" : STATUS[s].tone === "ok" ? "bg-ok" : "bg-copper",
                          )}
                          initial={{ width: 0 }}
                          animate={{ width: `${(n / max) * 100}%` }}
                          transition={{ type: "spring", duration: 0.8, bounce: 0 }}
                        />
                      )}
                    </span>
                    <span className="text-right font-semibold tnum">{loading ? "" : n}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="Latest bookings" action={<Link to="/app/bookings" className="text-[13px] font-semibold text-board hover:underline">See all</Link>} bodyClassName="p-0">
          {recent.isLoading ? (
            <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : (
            <ul className="divide-y divide-line">
              {recent.data?.items.map((b) => (
                <li key={b.id}>
                  <BookingRow b={b} role="ADMIN" meta={b.customer?.name} trace={false} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
