import type { BookingStatus, DeliveryStatus, Invoice, PaymentMethod, PickupStatus, Role } from "./api/types";

export type Tone = "neutral" | "moving" | "attention" | "ok" | "bad";

export const STATUS: Record<BookingStatus, { label: string; tone: Tone; hint: string }> = {
  PENDING: { label: "Booked", tone: "neutral", hint: "Waiting for a pickup to be scheduled" },
  PICKUP_ASSIGNED: { label: "Pickup scheduled", tone: "moving", hint: "A staff member is assigned to collect the device" },
  DEVICE_COLLECTED: { label: "Collected", tone: "moving", hint: "Device is at the service centre, waiting for a technician" },
  DIAGNOSING: { label: "Being diagnosed", tone: "moving", hint: "A technician is inspecting the device" },
  AWAITING_APPROVAL: { label: "Awaiting approval", tone: "attention", hint: "The estimate is ready and needs the customer's decision" },
  APPROVED: { label: "Approved", tone: "ok", hint: "Customer approved the cost and time. Repair can start." },
  ESTIMATE_REJECTED: { label: "Estimate rejected", tone: "bad", hint: "The device will be returned without repair" },
  REPAIRING: { label: "In repair", tone: "moving", hint: "The technician is working on the device" },
  REPAIRED: { label: "Repaired", tone: "ok", hint: "Repair is done and the invoice is ready" },
  DELIVERY_ASSIGNED: { label: "Delivery scheduled", tone: "moving", hint: "A staff member is bringing the device back" },
  COMPLETED: { label: "Delivered", tone: "ok", hint: "Device is back with the customer" },
  CANCELLED: { label: "Cancelled", tone: "bad", hint: "The booking was cancelled before collection" },
};

export const ALL_STATUSES = Object.keys(STATUS) as BookingStatus[];

export const PICKUP_STATUS: Record<PickupStatus, { label: string; tone: Tone }> = {
  ASSIGNED: { label: "Assigned", tone: "neutral" },
  ON_THE_WAY: { label: "On the way", tone: "moving" },
  COLLECTED: { label: "Collected", tone: "ok" },
  FAILED: { label: "Failed attempt", tone: "bad" },
};

export const DELIVERY_STATUS: Record<DeliveryStatus, { label: string; tone: Tone }> = {
  ASSIGNED: { label: "Assigned", tone: "neutral" },
  OUT_FOR_DELIVERY: { label: "Out for delivery", tone: "moving" },
  DELIVERED: { label: "Delivered", tone: "ok" },
  FAILED: { label: "Failed attempt", tone: "bad" },
};

export const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  CASH: "Cash",
  CARD: "Card",
  BANK_TRANSFER: "Bank transfer",
  MOBILE_BANKING: "bKash / Nagad",
};

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Admin",
  CUSTOMER: "Customer",
  TECHNICIAN: "Technician",
  STAFF: "Pickup & delivery",
};

export const ROLE_HOME: Record<Role, string> = {
  ADMIN: "/app/overview",
  CUSTOMER: "/app/repairs",
  TECHNICIAN: "/app/jobs",
  STAFF: "/app/pickups",
};

/* ── The 7-step lifecycle from the proposal ── */
export const LIFECYCLE = [
  { key: "book", label: "Book", who: "You" },
  { key: "pickup", label: "Pickup", who: "Staff" },
  { key: "diagnose", label: "Diagnose", who: "Technician" },
  { key: "approve", label: "Approve", who: "You" },
  { key: "repair", label: "Repair", who: "Technician" },
  { key: "pay", label: "Pay", who: "You" },
  { key: "deliver", label: "Deliver", who: "Staff" },
] as const;

export type StepState = "done" | "active" | "todo" | "skipped" | "stopped";

/** Which of the 7 steps are done, active, skipped or stopped for a booking. */
export function lifecycleState(status: BookingStatus, invoice?: Pick<Invoice, "paymentStatus"> | null): StepState[] {
  const paid = invoice?.paymentStatus === "PAID";
  const fill = (done: number, active: number | null): StepState[] =>
    LIFECYCLE.map((_, i) => (i < done ? "done" : i === active ? "active" : "todo"));
  switch (status) {
    case "PENDING":
    case "PICKUP_ASSIGNED":
      return fill(1, 1);
    case "DEVICE_COLLECTED":
    case "DIAGNOSING":
      return fill(2, 2);
    case "AWAITING_APPROVAL":
      return fill(3, 3);
    case "APPROVED":
    case "REPAIRING":
      return fill(4, 4);
    case "REPAIRED":
    case "DELIVERY_ASSIGNED":
      return paid ? fill(6, 6) : fill(5, 5);
    case "COMPLETED": {
      const s = fill(7, null);
      return invoice ? s : s.map((x, i) => (i >= 3 && i <= 5 ? "skipped" : x)).map((x, i) => (i === 3 ? "stopped" : x));
    }
    case "ESTIMATE_REJECTED":
      return ["done", "done", "done", "stopped", "skipped", "skipped", "active"];
    case "CANCELLED":
      return ["done", "stopped", "todo", "todo", "todo", "todo", "todo"];
  }
}

/* ── Money and dates ── */
const taka = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
export const money = (v: string | number | null | undefined) => `৳${taka.format(Number(v ?? 0))}`;

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const shortFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
export const fmtDate = (v?: string | null) => (v ? dateFmt.format(new Date(v)) : "—");
export const fmtShort = (v?: string | null) => (v ? shortFmt.format(new Date(v)) : "—");
export const fmtDateTime = (v?: string | null) => (v ? `${shortFmt.format(new Date(v))}, ${timeFmt.format(new Date(v)).toLowerCase()}` : "—");

export function timeAgo(v: string) {
  const s = (Date.now() - new Date(v).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(v);
}

export const initials = (name?: string | null) =>
  (name ?? "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
