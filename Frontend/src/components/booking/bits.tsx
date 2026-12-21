import { clsx } from "clsx";
import { Laptop, Monitor, Refrigerator, Smartphone, Tablet, Tv, Wrench } from "lucide-react";
import { Link } from "react-router";
import type { Booking, BookingStatus, Role } from "@/lib/api/types";
import { fmtShort, lifecycleState, STATUS, timeAgo } from "@/lib/format";
import { Badge } from "@/components/ui";
import { LifecycleTrace } from "./LifecycleTrace";

export function DeviceIcon({ category, className }: { category?: string; className?: string }) {
  const Icon =
    category === "Mobile Phone" ? Smartphone
    : category === "Laptop" ? Laptop
    : category === "Desktop" ? Monitor
    : category === "Television" ? Tv
    : category === "Tablet" ? Tablet
    : category === "Home Appliance" ? Refrigerator
    : Wrench;
  return <Icon className={clsx("size-5", className)} strokeWidth={1.75} aria-hidden />;
}

export function StatusBadge({ status, role }: { status: BookingStatus; role?: Role }) {
  const meta = STATUS[status];
  const label = status === "AWAITING_APPROVAL" && role === "CUSTOMER" ? "Needs your approval" : meta.label;
  return (
    <Badge tone={meta.tone} className="max-w-full">
      <span title={meta.hint}>{label}</span>
    </Badge>
  );
}

export function TrackingCode({ code, className }: { code: string; className?: string }) {
  return <span className={clsx("font-semicond tnum text-[13px] font-semibold tracking-wide text-muted", className)}>{code}</span>;
}

/** One booking in a list: device, code, status and a small lifecycle trace. */
export function BookingRow({ b, role, meta, trace = true }: { b: Booking; role: Role; meta?: string; trace?: boolean }) {
  return (
    <Link
      to={`/app/bookings/${b.id}`}
      className={clsx(
        "group grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 px-5 py-4 transition-colors hover:bg-paper/70",
        trace ? "md:grid-cols-[auto_minmax(0,1fr)_240px_170px]" : "grid-cols-[auto_1fr_auto]",
      )}
    >
      <span className="grid size-11 place-items-center rounded-xl bg-board-100 text-board transition-colors group-hover:bg-board group-hover:text-copper">
        <DeviceIcon category={b.category?.name} />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-semicond text-[16px] font-bold">
          {b.brand} {b.model}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[13px] text-muted">
          <TrackingCode code={b.trackingCode} />
          <span>{meta ?? `Booked ${timeAgo(b.createdAt)}`}</span>
        </span>
      </span>
      {trace && (
        <span className="col-span-2 hidden md:col-span-1 md:block">
          <LifecycleTrace states={lifecycleState(b.status)} compact />
        </span>
      )}
      <span className={clsx("flex items-center justify-between gap-3", trace ? "col-span-2 md:col-span-1 md:justify-end" : "justify-end")}>
        <StatusBadge status={b.status} role={role} />
        <span className={clsx("text-[12.5px] text-faint md:hidden", !trace && "hidden")}>Pickup {fmtShort(b.preferredPickupDate)}</span>
      </span>
    </Link>
  );
}
