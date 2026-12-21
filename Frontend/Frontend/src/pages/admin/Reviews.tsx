import { useQuery } from "@tanstack/react-query";
import { clsx } from "clsx";
import { Eye, EyeOff, Star } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Avatar, Badge, Button, EmptyState, ErrorNote, PageHeader, Pagination, Segmented, Skeleton } from "@/components/ui";
import { qk, useAction } from "@/hooks/queries";
import { errorMessage } from "@/lib/api/client";
import { reviewsApi } from "@/lib/api/services";
import type { ReviewStatus } from "@/lib/api/types";
import { fmtDate } from "@/lib/format";

export default function ReviewsPage() {
  const [status, setStatus] = useState<ReviewStatus>("PENDING");
  const [page, setPage] = useState(1);
  const params = { status, page, limit: 10 };
  const q = useQuery({ queryKey: qk.reviews(params), queryFn: () => reviewsApi.list(params) });
  const moderate = useAction(
    (v: { id: string; status: "APPROVED" | "HIDDEN" }) => reviewsApi.moderate(v.id, { status: v.status }),
    (r) => (r.status === "APPROVED" ? "Review is now on the home page" : "Review hidden"),
  );

  return (
    <>
      <PageHeader title="Reviews" description="Customers review a repair after delivery. Approved reviews appear on the home page." />
      <div className="mb-4">
        <Segmented
          label="Review status"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          options={[
            { value: "PENDING", label: "To check" },
            { value: "APPROVED", label: "Shown" },
            { value: "HIDDEN", label: "Hidden" },
          ]}
        />
      </div>
      {q.error && <ErrorNote>{errorMessage(q.error)}</ErrorNote>}
      {q.isLoading ? (
        <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}</div>
      ) : !q.data?.items.length ? (
        <div className="rounded-2xl border border-line bg-card">
          <EmptyState icon={<Star className="size-5" />} title={status === "PENDING" ? "All caught up" : "Nothing here"} description={status === "PENDING" ? "New reviews will wait here until you check them." : undefined} />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-card">
          <ul className="divide-y divide-line">
            {q.data.items.map((r) => (
              <li key={r.id} className="grid gap-4 p-5 md:grid-cols-[1fr_auto]">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex gap-0.5" aria-label={`${r.rating} out of 5`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className={clsx("size-4", n <= r.rating ? "fill-copper text-copper" : "text-line")} />
                      ))}
                    </span>
                    <Link to={`/app/bookings/${r.bookingId}`} className="text-[13px] font-semibold text-muted hover:text-ink hover:underline">
                      {r.booking?.brand} {r.booking?.model}
                    </Link>
                  </div>
                  <p className="mt-2.5 max-w-[70ch] text-[15.5px] leading-relaxed">{r.comment ? `“${r.comment}”` : <span className="text-muted">No comment, rating only.</span>}</p>
                  <p className="mt-3 flex items-center gap-2 text-[13px] text-muted">
                    <Avatar name={r.customer?.name} size={24} /> {r.customer?.name}, {fmtDate(r.createdAt)}
                  </p>
                </div>
                <div className="flex items-start gap-2 md:flex-col md:items-end">
                  {r.status !== "PENDING" && <Badge tone={r.status === "APPROVED" ? "ok" : "neutral"}>{r.status === "APPROVED" ? "Shown" : "Hidden"}</Badge>}
                  <div className="flex gap-2">
                    {r.status !== "APPROVED" && (
                      <Button size="sm" variant="ok" icon={<Eye className="size-3.5" />} onClick={() => moderate.mutate({ id: r.id, status: "APPROVED" })}>
                        Show
                      </Button>
                    )}
                    {r.status !== "HIDDEN" && (
                      <Button size="sm" variant="secondary" icon={<EyeOff className="size-3.5" />} onClick={() => moderate.mutate({ id: r.id, status: "HIDDEN" })}>
                        Hide
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={q.data.meta.page} totalPages={q.data.meta.totalPages} total={q.data.meta.total} onPage={setPage} />
        </div>
      )}
    </>
  );
}
