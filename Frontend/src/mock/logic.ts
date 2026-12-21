// Business rules, copied from the handbook's services (Chapter 6).
// Each function takes the acting user and the input, and throws MockError like the API's AppError.
import type { BookingStatus, PaymentMethod, Role } from "@/lib/api/types";
import { clock, codes, type BookingRow, type MockDb, type UserRow, uuid } from "./store";

export class MockError extends Error {
  status: number;
  details?: { field: string; message: string }[];
  constructor(status: number, message: string, details?: { field: string; message: string }[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export type Actor = { id: string; role: Role };
const iso = () => clock.now().toISOString();

/* ─────────── Validation helper (mirrors the Zod 400 response) ─────────── */
type Rule = [field: string, ok: boolean, message: string];
export function check(rules: Rule[]) {
  const failed = rules.filter(([, ok]) => !ok).map(([field, , message]) => ({ field, message }));
  if (failed.length) throw new MockError(400, "Validation failed.", failed);
}
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/* ─────────── Lookups ─────────── */
function findBooking(db: MockDb, id: string) {
  const b = db.bookings.find((x) => x.id === id);
  if (!b) throw new MockError(404, "Booking not found.");
  return b;
}
function activeUserWithRole(db: MockDb, id: string, role: Role, label: string) {
  const u = db.users.find((x) => x.id === id);
  if (!u || u.role !== role || !u.isActive) throw new MockError(400, `Selected user is not an active ${label}.`);
  return u;
}

/* ─────────── Ownership: which bookings can this user see? ─────────── */
export function canSeeBooking(db: MockDb, actor: Actor, b: BookingRow) {
  switch (actor.role) {
    case "ADMIN":
      return true;
    case "CUSTOMER":
      return b.customerId === actor.id;
    case "TECHNICIAN":
      return b.technicianId === actor.id;
    case "STAFF":
      return (
        db.pickups.some((p) => p.bookingId === b.id && p.staffId === actor.id) ||
        db.deliveries.some((d) => d.bookingId === b.id && d.staffId === actor.id)
      );
  }
}
export function visibleBooking(db: MockDb, actor: Actor, id: string) {
  const b = findBooking(db, id);
  if (!canSeeBooking(db, actor, b)) throw new MockError(404, "Booking not found.");
  return b;
}

/* ─────────── The booking state machine ─────────── */
function moveBookingStatus(
  db: MockDb,
  b: BookingRow,
  allowedFrom: BookingStatus[],
  to: BookingStatus,
  actor: Actor,
  note?: string | null,
) {
  if (!allowedFrom.includes(b.status)) {
    throw new MockError(409, `Booking is ${b.status}. This action needs: ${allowedFrom.join(" or ")}.`);
  }
  const from = b.status;
  b.status = to;
  b.updatedAt = iso();
  db.history.push({
    id: uuid(),
    bookingId: b.id,
    fromStatus: from,
    toStatus: to,
    changedById: actor.id,
    note: note ?? null,
    createdAt: iso(),
  });
}

/* ─────────── Auth & users ─────────── */
export function register(db: MockDb, body: Record<string, unknown>) {
  const name = str(body.name);
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  check([
    ["name", name.length >= 2 && name.length <= 100, "Name must be 2–100 characters"],
    ["email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Invalid email address"],
    ["password", password.length >= 8, "Password must be at least 8 characters"],
    ["password", password.length <= 72, "Password must be at most 72 characters"],
  ]);
  if (db.users.some((u) => u.email === email)) throw new MockError(409, "Email is already registered.");
  const user: UserRow = {
    id: uuid(),
    name,
    email,
    phone: str(body.phone) || null,
    address: str(body.address) || null,
    role: "CUSTOMER",
    isActive: true,
    password,
    createdAt: iso(),
    updatedAt: iso(),
  };
  db.users.push(user);
  return user;
}

export function login(db: MockDb, body: Record<string, unknown>) {
  const email = str(body.email).toLowerCase();
  check([
    ["email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Invalid email address"],
    ["password", typeof body.password === "string" && body.password.length > 0, "Password is required"],
  ]);
  const user = db.users.find((u) => u.email === email);
  if (!user || user.password !== body.password) throw new MockError(401, "Invalid email or password.");
  if (!user.isActive) throw new MockError(403, "Your account is deactivated. Contact support.");
  return user;
}

export function createStaffUser(db: MockDb, body: Record<string, unknown>) {
  const role = body.role as Role;
  check([["role", ["ADMIN", "TECHNICIAN", "STAFF"].includes(role), "Role must be ADMIN, TECHNICIAN or STAFF"]]);
  const u = register(db, body);
  u.role = role;
  return u;
}

/* ─────────── Bookings ─────────── */
export function createBooking(db: MockDb, actor: Actor, body: Record<string, unknown>) {
  const brand = str(body.brand);
  const model = str(body.model);
  const problem = str(body.problemDescription);
  const address = str(body.pickupAddress);
  const dateRaw = str(body.preferredPickupDate);
  const date = new Date(dateRaw);
  const today = clock.now();
  today.setHours(0, 0, 0, 0);
  const imageUrls = Array.isArray(body.imageUrls) ? (body.imageUrls as string[]) : [];
  check([
    ["categoryId", str(body.categoryId).length > 0, "Choose a device category"],
    ["brand", brand.length >= 1, "Brand is required"],
    ["model", model.length >= 1, "Model is required"],
    ["problemDescription", problem.length >= 10, "Describe the problem in at least 10 characters"],
    ["pickupAddress", address.length >= 5, "Pickup address is required"],
    ["preferredPickupDate", !Number.isNaN(date.getTime()), "Choose a pickup date"],
    ["preferredPickupDate", Number.isNaN(date.getTime()) || date.getTime() >= today.getTime(), "Preferred pickup date cannot be in the past"],
    ["imageUrls", imageUrls.length <= 5, "At most 5 photos"],
  ]);
  if (!db.categories.some((c) => c.id === body.categoryId)) throw new MockError(404, "Category not found.");

  const b: BookingRow = {
    id: uuid(),
    trackingCode: codes.tracking(),
    customerId: actor.id,
    categoryId: String(body.categoryId),
    technicianId: null,
    brand,
    model,
    problemDescription: problem,
    pickupAddress: address,
    preferredPickupDate: new Date(dateRaw + (dateRaw.length === 10 ? "T00:00:00.000Z" : "")).toISOString(),
    status: "PENDING",
    cancelReason: null,
    createdAt: iso(),
    updatedAt: iso(),
  };
  db.bookings.push(b);
  imageUrls.forEach((url) => db.images.push({ id: uuid(), bookingId: b.id, url, createdAt: iso() }));
  db.history.push({ id: uuid(), bookingId: b.id, fromStatus: null, toStatus: "PENDING", changedById: actor.id, note: null, createdAt: iso() });
  return b;
}

export function cancelBooking(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const reason = str(body.reason);
  check([["reason", reason.length >= 3, "Give a reason of at least 3 characters"]]);
  const b = visibleBooking(db, actor, id);
  if (!["PENDING", "PICKUP_ASSIGNED"].includes(b.status)) {
    throw new MockError(409, "This booking can no longer be cancelled because the device has been collected.");
  }
  moveBookingStatus(db, b, ["PENDING", "PICKUP_ASSIGNED"], "CANCELLED", actor, reason);
  b.cancelReason = reason;
  return b;
}

export function assignTechnician(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const b = findBooking(db, id);
  activeUserWithRole(db, str(body.technicianId), "TECHNICIAN", "technician");
  moveBookingStatus(db, b, ["DEVICE_COLLECTED"], "DIAGNOSING", actor);
  b.technicianId = str(body.technicianId);
  return b;
}

/* ─────────── Pickups ─────────── */
export function assignPickup(db: MockDb, actor: Actor, body: Record<string, unknown>) {
  const b = findBooking(db, str(body.bookingId));
  activeUserWithRole(db, str(body.staffId), "STAFF", "staff member");
  if (db.pickups.some((p) => p.bookingId === b.id)) throw new MockError(409, "A pickup is already assigned for this booking.");
  moveBookingStatus(db, b, ["PENDING"], "PICKUP_ASSIGNED", actor);
  const p = { id: uuid(), bookingId: b.id, staffId: str(body.staffId), status: "ASSIGNED" as const, note: str(body.note) || null, assignedAt: iso(), collectedAt: null, updatedAt: iso() };
  db.pickups.push(p);
  return p;
}

function ownPickup(db: MockDb, actor: Actor, id: string) {
  const p = db.pickups.find((x) => x.id === id);
  if (!p || p.staffId !== actor.id) throw new MockError(404, "Pickup not found.");
  return p;
}

export function setPickupStatus(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const status = body.status as "ON_THE_WAY" | "FAILED";
  check([["status", status === "ON_THE_WAY" || status === "FAILED", "Status must be ON_THE_WAY or FAILED"]]);
  const p = ownPickup(db, actor, id);
  const b = findBooking(db, p.bookingId);
  if (p.status === "COLLECTED" || b.status !== "PICKUP_ASSIGNED") throw new MockError(409, "This pickup can no longer change.");
  p.status = status;
  p.note = str(body.note) || p.note;
  p.updatedAt = iso();
  return p;
}

export function collectPickup(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const p = ownPickup(db, actor, id);
  const b = findBooking(db, p.bookingId);
  if (p.status === "COLLECTED") throw new MockError(409, "Device was already collected.");
  moveBookingStatus(db, b, ["PICKUP_ASSIGNED"], "DEVICE_COLLECTED", actor, str(body.note) || null);
  p.status = "COLLECTED";
  p.collectedAt = iso();
  p.updatedAt = iso();
  if (str(body.note)) p.note = str(body.note);
  return p;
}

/* ─────────── Diagnoses ─────────── */
export function submitDiagnosis(db: MockDb, actor: Actor, body: Record<string, unknown>) {
  const findings = str(body.findings);
  const repairDescription = str(body.repairDescription);
  const cost = Number(body.estimatedCost);
  const days = Number(body.estimatedDurationDays);
  check([
    ["findings", findings.length >= 5, "Describe what you found (at least 5 characters)"],
    ["repairDescription", repairDescription.length >= 5, "Describe the repair (at least 5 characters)"],
    ["estimatedCost", Number.isFinite(cost) && cost >= 0, "Cost must be 0 or more"],
    ["estimatedDurationDays", Number.isInteger(days) && days > 0, "Duration must be a whole number of days, at least 1"],
  ]);
  const b = findBooking(db, str(body.bookingId));
  if (b.technicianId !== actor.id) throw new MockError(404, "Booking not found or not assigned to you.");
  moveBookingStatus(db, b, ["DIAGNOSING"], "AWAITING_APPROVAL", actor);
  const d = {
    id: uuid(),
    bookingId: b.id,
    technicianId: actor.id,
    findings,
    repairDescription,
    estimatedCost: String(cost),
    estimatedDurationDays: days,
    status: "PENDING_APPROVAL" as const,
    customerNote: null,
    respondedAt: null,
    createdAt: iso(),
    updatedAt: iso(),
  };
  db.diagnoses.push(d);
  return d;
}

export function respondToDiagnosis(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const decision = body.decision as "APPROVE" | "REJECT";
  check([["decision", decision === "APPROVE" || decision === "REJECT", "Decision must be APPROVE or REJECT"]]);
  const d = db.diagnoses.find((x) => x.id === id);
  if (!d) throw new MockError(404, "Diagnosis not found.");
  const b = findBooking(db, d.bookingId);
  if (b.customerId !== actor.id) throw new MockError(404, "Diagnosis not found.");
  if (d.status !== "PENDING_APPROVAL") throw new MockError(409, "You have already answered this estimate.");
  const approve = decision === "APPROVE";
  moveBookingStatus(db, b, ["AWAITING_APPROVAL"], approve ? "APPROVED" : "ESTIMATE_REJECTED", actor, str(body.note) || null);
  d.status = approve ? "APPROVED" : "REJECTED";
  d.customerNote = str(body.note) || null;
  d.respondedAt = iso();
  d.updatedAt = iso();
  return d;
}

/* ─────────── Repairs & invoices ─────────── */
export function startRepair(db: MockDb, actor: Actor, body: Record<string, unknown>) {
  const b = findBooking(db, str(body.bookingId));
  if (b.technicianId !== actor.id) throw new MockError(404, "Booking not found or not assigned to you.");
  const d = db.diagnoses.find((x) => x.bookingId === b.id);
  // Layer 1 of the business rule (the service). Layers 2 and 3 are the state machine and the DB trigger.
  if (!d || d.status !== "APPROVED") {
    throw new MockError(409, "Repair cannot start: the customer has not approved the estimated cost and duration.");
  }
  moveBookingStatus(db, b, ["APPROVED"], "REPAIRING", actor);
  const r = { id: uuid(), bookingId: b.id, diagnosisId: d.id, technicianId: actor.id, status: "IN_PROGRESS" as const, startedAt: iso(), completedAt: null };
  db.repairs.push(r);
  return r;
}

function ownRepair(db: MockDb, actor: Actor, id: string) {
  const r = db.repairs.find((x) => x.id === id);
  if (!r || r.technicianId !== actor.id) throw new MockError(404, "Repair not found.");
  return r;
}

export function addRepairProgress(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const note = str(body.note);
  check([["note", note.length >= 3, "Write a note of at least 3 characters"]]);
  const r = ownRepair(db, actor, id);
  if (r.status === "COMPLETED") throw new MockError(409, "This repair is already completed.");
  const u = { id: uuid(), repairId: r.id, note, createdAt: iso() };
  db.repairUpdates.push(u);
  return u;
}

export function completeRepair(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const r = ownRepair(db, actor, id);
  if (r.status === "COMPLETED") throw new MockError(409, "This repair is already completed.");
  const b = findBooking(db, r.bookingId);
  const d = db.diagnoses.find((x) => x.id === r.diagnosisId)!;
  moveBookingStatus(db, b, ["REPAIRING"], "REPAIRED", actor, str(body.note) || null);
  r.status = "COMPLETED";
  r.completedAt = iso();
  if (str(body.note)) db.repairUpdates.push({ id: uuid(), repairId: r.id, note: str(body.note), createdAt: iso() });
  const inv = {
    id: uuid(),
    invoiceNumber: codes.invoice(),
    bookingId: b.id,
    amount: d.estimatedCost,
    paymentStatus: "UNPAID" as const,
    paymentMethod: null,
    paidAt: null,
    createdAt: iso(),
    updatedAt: iso(),
  };
  db.invoices.push(inv);
  return { repair: r, invoice: inv };
}

export function canSeeInvoice(db: MockDb, actor: Actor, bookingId: string) {
  const b = db.bookings.find((x) => x.id === bookingId);
  return !!b && canSeeBooking(db, actor, b);
}

export function recordPayment(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const method = body.paymentMethod as PaymentMethod;
  check([["paymentMethod", ["CASH", "CARD", "BANK_TRANSFER", "MOBILE_BANKING"].includes(method), "Choose a payment method"]]);
  const inv = db.invoices.find((x) => x.id === id);
  if (!inv) throw new MockError(404, "Invoice not found.");
  if (actor.role === "STAFF" && !db.deliveries.some((d) => d.bookingId === inv.bookingId && d.staffId === actor.id)) {
    throw new MockError(404, "Invoice not found.");
  }
  if (inv.paymentStatus === "PAID") throw new MockError(409, "This invoice is already paid.");
  inv.paymentStatus = "PAID";
  inv.paymentMethod = method;
  inv.paidAt = iso();
  inv.updatedAt = iso();
  return inv;
}

/* ─────────── Deliveries ─────────── */
export function assignDelivery(db: MockDb, actor: Actor, body: Record<string, unknown>) {
  const b = findBooking(db, str(body.bookingId));
  activeUserWithRole(db, str(body.staffId), "STAFF", "staff member");
  if (db.deliveries.some((d) => d.bookingId === b.id)) throw new MockError(409, "A delivery is already assigned for this booking.");
  moveBookingStatus(db, b, ["REPAIRED", "ESTIMATE_REJECTED"], "DELIVERY_ASSIGNED", actor);
  const d = { id: uuid(), bookingId: b.id, staffId: str(body.staffId), status: "ASSIGNED" as const, note: str(body.note) || null, assignedAt: iso(), deliveredAt: null, updatedAt: iso() };
  db.deliveries.push(d);
  return d;
}

function ownDelivery(db: MockDb, actor: Actor, id: string) {
  const d = db.deliveries.find((x) => x.id === id);
  if (!d || d.staffId !== actor.id) throw new MockError(404, "Delivery not found.");
  return d;
}

export function setDeliveryStatus(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const status = body.status as "OUT_FOR_DELIVERY" | "FAILED";
  check([["status", status === "OUT_FOR_DELIVERY" || status === "FAILED", "Status must be OUT_FOR_DELIVERY or FAILED"]]);
  const d = ownDelivery(db, actor, id);
  if (d.status === "DELIVERED") throw new MockError(409, "This delivery is already completed.");
  d.status = status;
  d.note = str(body.note) || d.note;
  d.updatedAt = iso();
  return d;
}

export function confirmDelivery(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const d = ownDelivery(db, actor, id);
  if (d.status === "DELIVERED") throw new MockError(409, "This delivery is already completed.");
  const inv = db.invoices.find((x) => x.bookingId === d.bookingId);
  if (inv && inv.paymentStatus !== "PAID") {
    throw new MockError(409, "Invoice is not paid yet. Record the payment before confirming delivery.");
  }
  const b = findBooking(db, d.bookingId);
  moveBookingStatus(db, b, ["DELIVERY_ASSIGNED"], "COMPLETED", actor, str(body.note) || null);
  d.status = "DELIVERED";
  d.deliveredAt = iso();
  d.updatedAt = iso();
  return d;
}

/* ─────────── Reviews ─────────── */
export function createReview(db: MockDb, actor: Actor, body: Record<string, unknown>) {
  const rating = Number(body.rating);
  check([["rating", Number.isInteger(rating) && rating >= 1 && rating <= 5, "Rating must be between 1 and 5"]]);
  const b = findBooking(db, str(body.bookingId));
  if (b.customerId !== actor.id) throw new MockError(404, "Booking not found.");
  if (b.status !== "COMPLETED") throw new MockError(409, "You can review a booking only after the device is delivered.");
  if (db.reviews.some((r) => r.bookingId === b.id)) throw new MockError(409, "You have already reviewed this booking.");
  const r = {
    id: uuid(),
    bookingId: b.id,
    customerId: actor.id,
    rating,
    comment: str(body.comment) || null,
    status: "PENDING" as const,
    moderatedById: null,
    moderationNote: null,
    createdAt: iso(),
    updatedAt: iso(),
  };
  db.reviews.push(r);
  return r;
}

export function moderateReview(db: MockDb, actor: Actor, id: string, body: Record<string, unknown>) {
  const status = body.status as "APPROVED" | "HIDDEN";
  check([["status", status === "APPROVED" || status === "HIDDEN", "Status must be APPROVED or HIDDEN"]]);
  const r = db.reviews.find((x) => x.id === id);
  if (!r) throw new MockError(404, "Review not found.");
  r.status = status;
  r.moderatedById = actor.id;
  r.moderationNote = str(body.moderationNote) || null;
  r.updatedAt = iso();
  return r;
}
