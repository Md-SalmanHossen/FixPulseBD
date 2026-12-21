import { CalendarDays, MapPin, Phone, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { DeviceIcon, TrackingCode } from "@/components/booking/bits";
import { Badge, Button, EmptyState, Skeleton } from "@/components/ui";
import type { BookingSummary } from "@/lib/api/types";
import { fmtDate, type Tone } from "@/lib/format";

/** A list of stops for pickup or delivery staff. */
export function RunSheet({
  loading,
  items,
  emptyTitle,
  emptyText,
  emptyIcon,
}: {
  loading: boolean;
  items: { id: string; booking?: BookingSummary; status: { label: string; tone: Tone }; note?: string | null; cta: string }[];
  emptyTitle: string;
  emptyText: string;
  emptyIcon: ReactNode;
}) {
  if (loading)
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1].map((i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}
      </div>
    );
  if (!items.length)
    return (
      <div className="rounded-2xl border border-line bg-card">
        <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyText} />
      </div>
    );
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {items.map(({ id, booking: b, status, note, cta }) => (
        <li key={id} className="flex flex-col rounded-2xl border border-line bg-card">
          <div className="flex items-start justify-between gap-3 p-5 pb-4">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-board-100 text-board">
                <DeviceIcon category={b?.category?.name} />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semicond text-[16px] font-bold">
                  {b?.brand} {b?.model}
                </p>
                {b && <TrackingCode code={b.trackingCode} />}
              </div>
            </div>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <dl className="flex-1 space-y-2 border-t border-line px-5 py-4 text-[14px]">
            <div className="flex gap-2.5">
              <dt className="sr-only">Customer</dt>
              <UserRound className="mt-0.5 size-4 shrink-0 text-copper" />
              <dd className="font-semibold">{b?.customer?.name}</dd>
            </div>
            {b?.customer?.phone && (
              <div className="flex gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0 text-copper" />
                <dt className="sr-only">Phone</dt>
                <dd>
                  <a href={`tel:${b.customer.phone}`} className="hover:underline">{b.customer.phone}</a>
                </dd>
              </div>
            )}
            <div className="flex gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-copper" />
              <dt className="sr-only">Address</dt>
              <dd>{b?.pickupAddress}</dd>
            </div>
            {b?.preferredPickupDate && (
              <div className="flex gap-2.5">
                <CalendarDays className="mt-0.5 size-4 shrink-0 text-copper" />
                <dt className="sr-only">Date</dt>
                <dd>Customer prefers {fmtDate(b.preferredPickupDate)}</dd>
              </div>
            )}
            {note && <p className="pl-[26px] text-[13px] text-muted">Note: {note}</p>}
          </dl>
          <div className="border-t border-line p-3">
            <Link to={`/app/bookings/${b?.id}`}>
              <Button variant="secondary" className="w-full">{cta}</Button>
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
