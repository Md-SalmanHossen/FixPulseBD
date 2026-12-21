import { clsx } from "clsx";
import { ArrowLeft, Ban, CreditCard, Star } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import {
  AdminActions,
  EstimateDecision,
  PaymentRecorder,
  ReviewForm,
  StaffActions,
  TechnicianActions,
  VideoConsultCard,
} from "@/components/booking/Actions";
import { DeviceIcon, StatusBadge, TrackingCode } from "@/components/booking/bits";
import { LifecycleTrace } from "@/components/booking/LifecycleTrace";
import { Avatar, Badge, Button, EmptyState, ErrorNote, Field, Modal, Panel, Skeleton, Textarea } from "@/components/ui";
import { useAction, useBooking } from "@/hooks/queries";
import { ApiError, errorMessage } from "@/lib/api/client";
import { bookingsApi } from "@/lib/api/services";
import type { BookingDetail, PersonRef, Role } from "@/lib/api/types";
import { useUser } from "@/lib/auth";
import {
  DELIVERY_STATUS,
  fmtDate,
  fmtDateTime,
  lifecycleState,
  money,
  PAYMENT_METHOD,
  PICKUP_STATUS,
  ROLE_HOME,
  STATUS,
} from "@/lib/format";

const BACK: Record<Role, [string, string]> = {
  CUSTOMER: ["/app/repairs", "My repairs"],
  TECHNICIAN: ["/app/jobs", "My jobs"],
  STAFF: [ROLE_HOME.STAFF, "Pickups"],
  ADMIN: ["/app/bookings", "Bookings"],
};

export default function BookingDetailPage() {
  const { id = "" } = useParams();
  const user = useUser();
  const { data: b, isLoading, error } = useBooking(id);
  const [backTo, backLabel] = BACK[user.role];

  return (
    <>
      <Link to={backTo} className="mb-5 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> {backLabel}
      </Link>
      {isLoading ? (
        <DetailSkeleton />
      ) : error ? (
        error instanceof ApiError && error.status === 404 ? (
          <EmptyState title="Booking not found" description="It may not exist, or it isn't assigned to you." />
        ) : (
          <ErrorNote>{errorMessage(error)}</ErrorNote>
        )
      ) : b ? (
        <Detail b={b} role={user.role} me={user.id} />
      ) : null}
    </>
  );
}

function Detail({ b, role, me }: { b: BookingDetail; role: Role; me: string }) {
  const canCancel = (role === "CUSTOMER" || role === "ADMIN") && (b.status === "PENDING" || b.status === "PICKUP_ASSIGNED");
  const awaitingCustomer = role === "CUSTOMER" && b.diagnosis?.status === "PENDING_APPROVAL";

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <span className="mt-1 grid size-14 shrink-0 place-items-center rounded-2xl bg-board text-copper">
            <DeviceIcon category={b.category?.name} className="size-7" />
          </span>
          <div className="min-w-0">
            <h1 className="font-cond text-[34px] leading-[1.02] font-extrabold sm:text-[42px]">
              {b.brand} {b.model}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-muted">
              <TrackingCode code={b.trackingCode} className="text-[14px] text-ink" />
              <span>{b.category?.name}</span>
              <span>Booked {fmtDate(b.createdAt)}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={b.status} role={role} />
          {canCancel && <CancelBooking id={b.id} />}
        </div>
      </header>

      {/* Lifecycle */}
      <section className="rounded-2xl border border-line bg-card px-4 pt-6 pb-5 sm:px-6">
        <LifecycleTrace states={lifecycleState(b.status, b.invoice)} showWho />
        <p className="mt-5 border-t border-line pt-4 text-center text-[14px] text-muted">
          {b.status === "CANCELLED" && b.cancelReason
            ? `Cancelled: ${b.cancelReason}`
            : role === "CUSTOMER" && b.status === "AWAITING_APPROVAL"
              ? "Your estimate is ready. Approve or reject it below. Nothing is repaired until you decide."
              : STATUS[b.status].hint}
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {role === "ADMIN" && <AdminActions b={b} />}
          {role === "TECHNICIAN" && <TechnicianActions b={b} />}
          {role === "STAFF" && <StaffActions b={b} me={me} />}
          {role === "CUSTOMER" && b.status === "COMPLETED" && !b.review && <ReviewForm bookingId={b.id} />}

          {b.diagnosis && (
            <section className={clsx("overflow-hidden rounded-2xl border bg-card", awaitingCustomer ? "border-warn/40" : "border-line")}>
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                <h2 className="font-semicond text-[17px] font-bold">Diagnosis and estimate</h2>
                <Badge tone={b.diagnosis.status === "APPROVED" ? "ok" : b.diagnosis.status === "REJECTED" ? "bad" : "attention"}>
                  {b.diagnosis.status === "APPROVED" ? "Approved" : b.diagnosis.status === "REJECTED" ? "Rejected" : "Waiting for customer"}
                </Badge>
              </header>
              <div className="grid gap-5 p-5 sm:grid-cols-[1fr_200px]">
                <div className="space-y-4">
                  <div>
                    <p className="text-[13px] font-semibold text-muted">What's wrong</p>
                    <p className="mt-1 text-[15px] leading-relaxed">{b.diagnosis.findings}</p>
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-muted">What the repair involves</p>
                    <p className="mt-1 text-[15px] leading-relaxed">{b.diagnosis.repairDescription}</p>
                  </div>
                  <p className="flex items-center gap-2 text-[13px] text-muted">
                    <Avatar name={b.diagnosis.technician?.name ?? b.technician?.name} size={24} />
                    {b.diagnosis.technician?.name ?? b.technician?.name}, {fmtDateTime(b.diagnosis.createdAt)}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line sm:grid-cols-1">
                  <div className="bg-paper p-4">
                    <p className="text-[12.5px] text-muted">Cost</p>
                    <p className="font-cond tnum text-[34px] leading-tight font-extrabold">{money(b.diagnosis.estimatedCost)}</p>
                  </div>
                  <div className="bg-paper p-4">
                    <p className="text-[12.5px] text-muted">Time needed</p>
                    <p className="font-cond tnum text-[34px] leading-tight font-extrabold">
                      {b.diagnosis.estimatedDurationDays} {b.diagnosis.estimatedDurationDays === 1 ? "day" : "days"}
                    </p>
                  </div>
                </div>
              </div>
              {b.diagnosis.customerNote && (
                <p className="border-t border-line px-5 py-3 text-[14px]">
                  <span className="text-muted">Customer's note: </span>“{b.diagnosis.customerNote}”
                </p>
              )}
              {awaitingCustomer && <EstimateDecision b={b} />}
            </section>
          )}

          {awaitingCustomer && <VideoConsultCard />}

          {b.repair && (
            <Panel title="Repair log" action={<Badge tone={b.repair.status === "COMPLETED" ? "ok" : "moving"}>{b.repair.status === "COMPLETED" ? "Completed" : "In progress"}</Badge>}>
              <ol className="relative space-y-5 border-l-2 border-line pl-5">
                <LogItem time={b.repair.startedAt} text="Repair started" strong />
                {b.repair.updates?.map((u) => <LogItem key={u.id} time={u.createdAt} text={u.note} />)}
                {b.repair.completedAt && <LogItem time={b.repair.completedAt} text="Repair completed" strong done />}
              </ol>
            </Panel>
          )}

          <Panel title="Reported problem">
            <p className="text-[15px] leading-relaxed">{b.problemDescription}</p>
            {b.images && b.images.length > 0 && (
              <ul className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                {b.images.map((img) => (
                  <li key={img.id} className="aspect-square overflow-hidden rounded-xl border border-line bg-paper">
                    <a href={img.url} target="_blank" rel="noreferrer">
                      <img src={img.url} alt="Photo of the device" className="size-full object-cover" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Activity">
            <ol className="space-y-4">
              {b.history
                .slice()
                .reverse()
                .map((h) => (
                  <li key={h.id} className="grid grid-cols-[auto_1fr] gap-3">
                    <Avatar name={h.changedBy?.name} size={32} />
                    <div className="min-w-0">
                      <p className="text-[14.5px]">
                        <span className="font-semibold">{h.changedBy?.name ?? "Someone"}</span>{" "}
                        <span className="text-muted">{h.fromStatus ? "moved it to" : "booked the repair"}</span>{" "}
                        {h.fromStatus && <span className="font-semibold">{STATUS[h.toStatus].label}</span>}
                      </p>
                      {h.note && <p className="mt-0.5 text-[14px] text-muted">“{h.note}”</p>}
                      <p className="mt-0.5 text-[12.5px] text-faint">{fmtDateTime(h.createdAt)}</p>
                    </div>
                  </li>
                ))}
            </ol>
          </Panel>
        </div>

        {/* Side column */}
        <aside className="space-y-6">
          {b.invoice && (
            <section className="overflow-hidden rounded-2xl bg-board text-paper">
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] text-paper/60">Invoice</p>
                  <Badge tone={b.invoice.paymentStatus === "PAID" ? "ok" : "attention"} className={b.invoice.paymentStatus === "PAID" ? "bg-ok/20 text-[#8fe0b8]" : "bg-warn/20 text-[#f4c97a]"}>
                    {b.invoice.paymentStatus === "PAID" ? "Paid" : "Unpaid"}
                  </Badge>
                </div>
                <p className="mt-1 font-cond tnum text-[44px] leading-none font-black">{money(b.invoice.amount)}</p>
                <p className="mt-2 font-semicond tnum text-[13px] tracking-wide text-paper/60">{b.invoice.invoiceNumber}</p>
                {b.invoice.paymentStatus === "PAID" && (
                  <p className="mt-3 text-[13.5px] text-paper/75">
                    Paid by {b.invoice.paymentMethod ? PAYMENT_METHOD[b.invoice.paymentMethod] : "—"} on {fmtDate(b.invoice.paidAt)}
                  </p>
                )}
              </div>
              {b.invoice.paymentStatus === "UNPAID" && role === "CUSTOMER" && (
                <>
                  <div className="perforation h-3" aria-hidden />
                  <div className="space-y-3 p-5">
                    <Button variant="copper" className="w-full" disabled icon={<CreditCard className="size-4" />}>
                      Pay online with SSLCommerz
                    </Button>
                    <p className="text-[13px] text-paper/65">Online payment with bKash, Nagad and cards is coming soon. For now, pay the delivery staff when your device arrives.</p>
                  </div>
                </>
              )}
              {b.invoice.paymentStatus === "UNPAID" && role === "ADMIN" && (
                <div className="bg-card p-5 text-ink">
                  <PaymentRecorder invoiceId={b.invoice.id} amount={b.invoice.amount} />
                </div>
              )}
            </section>
          )}

          <Panel title="People">
            <ul className="space-y-4">
              <Person label="Customer" p={b.customer} />
              <Person label="Technician" p={b.technician} empty="Not assigned yet" />
              <Person
                label="Pickup"
                p={b.pickup?.staff}
                empty="Not scheduled yet"
                badge={b.pickup ? <Badge tone={PICKUP_STATUS[b.pickup.status].tone}>{PICKUP_STATUS[b.pickup.status].label}</Badge> : undefined}
              />
              {(b.delivery || ["REPAIRED", "ESTIMATE_REJECTED"].includes(b.status)) && (
                <Person
                  label="Delivery"
                  p={b.delivery?.staff}
                  empty="Not scheduled yet"
                  badge={b.delivery ? <Badge tone={DELIVERY_STATUS[b.delivery.status].tone}>{DELIVERY_STATUS[b.delivery.status].label}</Badge> : undefined}
                />
              )}
            </ul>
          </Panel>

          <Panel title="Pickup details">
            <dl className="space-y-3 text-[14.5px]">
              <div>
                <dt className="text-[13px] text-muted">Address</dt>
                <dd className="font-medium">{b.pickupAddress}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">Preferred date</dt>
                <dd className="font-medium">{fmtDate(b.preferredPickupDate)}</dd>
              </div>
              {b.pickup?.collectedAt && (
                <div>
                  <dt className="text-[13px] text-muted">Collected</dt>
                  <dd className="font-medium">{fmtDateTime(b.pickup.collectedAt)}</dd>
                </div>
              )}
              {b.delivery?.deliveredAt && (
                <div>
                  <dt className="text-[13px] text-muted">Delivered</dt>
                  <dd className="font-medium">{fmtDateTime(b.delivery.deliveredAt)}</dd>
                </div>
              )}
            </dl>
          </Panel>

          {b.review && (
            <Panel title="Review">
              <div className="flex gap-0.5" aria-label={`${b.review.rating} out of 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={clsx("size-5", n <= b.review!.rating ? "fill-copper text-copper" : "text-line")} />
                ))}
              </div>
              {b.review.comment && <p className="mt-3 text-[14.5px] leading-relaxed">“{b.review.comment}”</p>}
              <p className="mt-3 text-[13px] text-muted">
                {b.review.status === "PENDING" ? "Waiting for moderation" : b.review.status === "APPROVED" ? "Shown on the home page" : "Hidden by an admin"}
              </p>
            </Panel>
          )}
        </aside>
      </div>
    </div>
  );
}

function LogItem({ time, text, strong, done }: { time: string; text: string; strong?: boolean; done?: boolean }) {
  return (
    <li className="relative">
      <span className={clsx("absolute top-1.5 -left-[27px] size-3 rounded-full border-2", done ? "border-ok bg-ok" : strong ? "border-copper bg-copper" : "border-copper bg-card")} />
      <p className={clsx("text-[14.5px]", strong && "font-semibold")}>{text}</p>
      <p className="text-[12.5px] text-faint">{fmtDateTime(time)}</p>
    </li>
  );
}

function Person({ label, p, empty, badge }: { label: string; p?: PersonRef | null; empty?: string; badge?: ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <Avatar name={p?.name ?? "?"} size={38} className={p ? "" : "bg-paper text-faint"} />
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] text-muted">{label}</p>
        <p className="truncate text-[14.5px] font-semibold">{p?.name ?? <span className="font-normal text-faint">{empty}</span>}</p>
        {p?.phone && (
          <a href={`tel:${p.phone}`} className="text-[13px] text-muted hover:text-ink">
            {p.phone}
          </a>
        )}
      </div>
      {badge}
    </li>
  );
}

function CancelBooking({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const cancel = useAction((r: string) => bookingsApi.cancel(id, r), "Booking cancelled");
  return (
    <>
      <Button variant="danger" size="sm" onClick={() => setOpen(true)} icon={<Ban className="size-3.5" />}>
        Cancel booking
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Cancel this booking?" description="You can cancel until the device is collected.">
        <Field label="Reason" htmlFor="cancel-reason" hint="At least 3 characters">
          <Textarea id="cancel-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setOpen(false)}>Keep booking</Button>
          <Button variant="danger" disabled={reason.trim().length < 3} loading={cancel.isPending} onClick={() => cancel.mutate(reason.trim(), { onSuccess: () => setOpen(false) })}>
            Cancel booking
          </Button>
        </div>
      </Modal>
    </>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <Skeleton className="size-14 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
      <Skeleton className="h-28 rounded-2xl" />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  );
}
