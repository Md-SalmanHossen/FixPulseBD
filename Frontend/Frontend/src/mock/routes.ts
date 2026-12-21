// URL table for the mock API: same paths, roles, response shapes and status codes as Chapter 7.
import type { BookingStatus, Role } from "@/lib/api/types";
import * as L from "./logic";
import { MockError, type Actor } from "./logic";
import { saveDb, uuid, type BookingRow, type MockDb, type UserRow } from "./store";

type Q = Record<string, string>;
type Ctx = { db: MockDb; actor: Actor | null; params: Record<string, string>; query: Q; body: Record<string, unknown> };
type Result = { status?: number; message: string; data: unknown; meta?: unknown };
type Handler = (ctx: Ctx) => Result;
type Route = { method: string; pattern: RegExp; keys: string[]; auth: boolean; roles?: Role[]; handler: Handler };

const routes: Route[] = [];
function on(method: string, path: string, opts: { auth?: boolean; roles?: Role[] }, handler: Handler) {
  const keys: string[] = [];
  const pattern = new RegExp(
    "^" + path.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "$",
  );
  routes.push({ method, pattern, keys, auth: opts.auth ?? true, roles: opts.roles, handler });
}

/* ─────────── Views (what the API returns) ─────────── */
const safeUser = ({ password: _p, ...u }: UserRow) => u;
const person = (db: MockDb, id: string | null | undefined, extra: ("phone" | "email" | "role")[] = ["phone"]) => {
  const u = db.users.find((x) => x.id === id);
  if (!u) return null;
  const out: Record<string, unknown> = { id: u.id, name: u.name };
  extra.forEach((k) => (out[k] = u[k]));
  return out;
};
const categoryOf = (db: MockDb, id: string) => db.categories.find((c) => c.id === id);

function bookingListItem(db: MockDb, b: BookingRow) {
  return {
    ...b,
    category: categoryOf(db, b.categoryId),
    customer: person(db, b.customerId),
    technician: person(db, b.technicianId, []),
  };
}
function bookingSummary(db: MockDb, id: string) {
  const b = db.bookings.find((x) => x.id === id);
  if (!b) return undefined;
  return {
    id: b.id,
    trackingCode: b.trackingCode,
    brand: b.brand,
    model: b.model,
    status: b.status,
    pickupAddress: b.pickupAddress,
    preferredPickupDate: b.preferredPickupDate,
    category: categoryOf(db, b.categoryId),
    customer: person(db, b.customerId, ["phone", "email"]),
  };
}
function bookingDetail(db: MockDb, b: BookingRow) {
  const pickup = db.pickups.find((p) => p.bookingId === b.id);
  const diagnosis = db.diagnoses.find((d) => d.bookingId === b.id);
  const repair = db.repairs.find((r) => r.bookingId === b.id);
  const delivery = db.deliveries.find((d) => d.bookingId === b.id);
  return {
    ...bookingListItem(db, b),
    images: db.images.filter((i) => i.bookingId === b.id),
    pickup: pickup ? { ...pickup, staff: person(db, pickup.staffId) } : null,
    diagnosis: diagnosis ? { ...diagnosis, technician: person(db, diagnosis.technicianId, []) } : null,
    repair: repair
      ? { ...repair, updates: db.repairUpdates.filter((u) => u.repairId === repair.id).sort(byDate("createdAt", "asc")) }
      : null,
    invoice: db.invoices.find((i) => i.bookingId === b.id) ?? null,
    delivery: delivery ? { ...delivery, staff: person(db, delivery.staffId) } : null,
    review: db.reviews.find((r) => r.bookingId === b.id) ?? null,
    history: db.history
      .filter((h) => h.bookingId === b.id)
      .sort(byDate("createdAt", "asc"))
      .map((h) => ({ ...h, changedBy: person(db, h.changedById, ["role"]) })),
  };
}

function byDate<T>(key: keyof T, order: "asc" | "desc") {
  return (a: T, b: T) => {
    const d = new Date(a[key] as string).getTime() - new Date(b[key] as string).getTime();
    return order === "asc" ? d : -d;
  };
}

function paginate<T>(items: T[], query: Q) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const total = items.length;
  return {
    data: items.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

const actorOf = (ctx: Ctx) => ctx.actor!;

/* ─────────── Health & auth ─────────── */
on("GET", "/health", { auth: false }, () => ({ message: "Api is running", data: { timestamp: new Date().toISOString() } }));

on("POST", "/auth/register", { auth: false }, ({ db, body }) => {
  const u = L.register(db, body);
  return { status: 201, message: "Registration successful", data: { user: safeUser(u), token: `mock.${u.id}` } };
});
on("POST", "/auth/login", { auth: false }, ({ db, body }) => {
  const u = L.login(db, body);
  return { message: "Login successful", data: { user: safeUser(u), token: `mock.${u.id}` } };
});
on("GET", "/auth/me", {}, ({ db, actor }) => ({
  message: "Profile fetched",
  data: safeUser(db.users.find((u) => u.id === actor!.id)!),
}));
on("PATCH", "/auth/me", {}, ({ db, actor, body }) => {
  const u = db.users.find((x) => x.id === actor!.id)!;
  const fields = (["name", "phone", "address"] as const).filter((k) => typeof body[k] === "string");
  L.check([["_", fields.length > 0, "Send at least one field to update"]]);
  fields.forEach((k) => (u[k] = String(body[k]).trim()));
  L.check([["name", u.name.length >= 2, "Name must be at least 2 characters"]]);
  u.updatedAt = new Date().toISOString();
  return { message: "Profile updated", data: safeUser(u) };
});
on("PATCH", "/auth/change-password", {}, ({ db, actor, body }) => {
  const u = db.users.find((x) => x.id === actor!.id)!;
  const next = String(body.newPassword ?? "");
  L.check([
    ["newPassword", next.length >= 8, "Password must be at least 8 characters"],
    ["newPassword", next !== body.currentPassword, "New password must be different from the current password"],
  ]);
  if (u.password !== body.currentPassword) throw new MockError(400, "Current password is incorrect.");
  u.password = next;
  return { message: "Password changed successfully", data: null };
});

/* ─────────── Users (admin) ─────────── */
on("GET", "/users", { roles: ["ADMIN"] }, ({ db, query }) => {
  let list = db.users.slice().sort(byDate("createdAt", "desc"));
  if (query.role) list = list.filter((u) => u.role === query.role);
  if (query.isActive) list = list.filter((u) => String(u.isActive) === query.isActive);
  if (query.search) {
    const s = query.search.toLowerCase();
    list = list.filter((u) => u.name.toLowerCase().includes(s) || u.email.includes(s) || (u.phone ?? "").includes(s));
  }
  const page = paginate(list.map(safeUser), query);
  return { message: "Users fetched", ...page };
});
on("POST", "/users", { roles: ["ADMIN"] }, ({ db, body }) => ({ status: 201, message: "User created", data: safeUser(L.createStaffUser(db, body)) }));
on("GET", "/users/:id", { roles: ["ADMIN"] }, ({ db, params }) => {
  const u = db.users.find((x) => x.id === params.id);
  if (!u) throw new MockError(404, "User not found.");
  return { message: "User fetched", data: safeUser(u) };
});
on("PATCH", "/users/:id", { roles: ["ADMIN"] }, ({ db, actor, params, body }) => {
  const u = db.users.find((x) => x.id === params.id);
  if (!u) throw new MockError(404, "User not found.");
  if (u.id === actor!.id && body.isActive === false) throw new MockError(400, "You cannot deactivate your own account.");
  (["name", "phone", "address", "role", "isActive"] as const).forEach((k) => {
    if (body[k] !== undefined) (u as unknown as Record<string, unknown>)[k] = body[k];
  });
  u.updatedAt = new Date().toISOString();
  return { message: "User updated", data: safeUser(u) };
});

/* ─────────── Categories ─────────── */
on("GET", "/categories", { auth: false }, ({ db }) => ({
  message: "Categories fetched",
  data: db.categories.slice().sort((a, b) => a.name.localeCompare(b.name)),
}));
on("POST", "/categories", { roles: ["ADMIN"] }, ({ db, body }) => {
  const name = String(body.name ?? "").trim();
  L.check([["name", name.length >= 2, "Name must be at least 2 characters"]]);
  if (db.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) throw new MockError(409, "A record with this value already exists.");
  const c = { id: uuid(), name, description: String(body.description ?? "").trim() || null, createdAt: new Date().toISOString() };
  db.categories.push(c);
  return { status: 201, message: "Category created", data: c };
});

/* ─────────── Bookings ─────────── */
on("POST", "/bookings", { roles: ["CUSTOMER"] }, ({ db, actor, body }) => {
  const b = L.createBooking(db, actor!, body);
  return {
    status: 201,
    message: "Booking created",
    data: { ...b, category: categoryOf(db, b.categoryId), images: db.images.filter((i) => i.bookingId === b.id) },
  };
});
on("GET", "/bookings", {}, ({ db, actor, query }) => {
  let list = db.bookings.filter((b) => L.canSeeBooking(db, actor!, b));
  if (query.status) list = list.filter((b) => b.status === (query.status as BookingStatus));
  if (query.categoryId) list = list.filter((b) => b.categoryId === query.categoryId);
  if (query.fromDate) list = list.filter((b) => new Date(b.createdAt) >= new Date(query.fromDate));
  if (query.toDate) list = list.filter((b) => new Date(b.createdAt) <= new Date(query.toDate + "T23:59:59"));
  if (query.search) {
    const s = query.search.toLowerCase();
    list = list.filter((b) => [b.trackingCode, b.brand, b.model].some((v) => v.toLowerCase().includes(s)));
  }
  const sortBy = (query.sortBy ?? "createdAt") as keyof BookingRow;
  const order = query.sortOrder === "asc" ? 1 : -1;
  list = list.slice().sort((a, b) => (String(a[sortBy]) > String(b[sortBy]) ? order : String(a[sortBy]) < String(b[sortBy]) ? -order : 0));
  const page = paginate(list.map((b) => bookingListItem(db, b)), query);
  return { message: "Bookings fetched", ...page };
});
on("GET", "/bookings/:id", {}, ({ db, actor, params }) => ({
  message: "Booking fetched",
  data: bookingDetail(db, L.visibleBooking(db, actor!, params.id)),
}));
on("PATCH", "/bookings/:id/cancel", { roles: ["CUSTOMER", "ADMIN"] }, ({ db, actor, params, body }) => ({
  message: "Booking cancelled",
  data: L.cancelBooking(db, actor!, params.id, body),
}));
on("PATCH", "/bookings/:id/assign-technician", { roles: ["ADMIN"] }, ({ db, actor, params, body }) => ({
  message: "Technician assigned",
  data: L.assignTechnician(db, actor!, params.id, body),
}));

/* ─────────── Pickups ─────────── */
on("POST", "/pickups", { roles: ["ADMIN"] }, (c) => ({ status: 201, message: "Pickup assigned", data: L.assignPickup(c.db, actorOf(c), c.body) }));
on("GET", "/pickups", { roles: ["ADMIN", "STAFF"] }, ({ db, actor, query }) => {
  let list = db.pickups.filter((p) => actor!.role === "ADMIN" || p.staffId === actor!.id);
  if (query.status) list = list.filter((p) => p.status === query.status);
  list = list.slice().sort(byDate("assignedAt", "desc"));
  const page = paginate(list.map((p) => ({ ...p, staff: person(db, p.staffId), booking: bookingSummary(db, p.bookingId) })), query);
  return { message: "Pickups fetched", ...page };
});
on("PATCH", "/pickups/:id/status", { roles: ["STAFF"] }, (c) => ({ message: "Pickup updated", data: L.setPickupStatus(c.db, actorOf(c), c.params.id, c.body) }));
on("PATCH", "/pickups/:id/collect", { roles: ["STAFF"] }, (c) => ({ message: "Device collected", data: L.collectPickup(c.db, actorOf(c), c.params.id, c.body) }));

/* ─────────── Diagnoses ─────────── */
on("POST", "/diagnoses", { roles: ["TECHNICIAN"] }, (c) => ({ status: 201, message: "Diagnosis submitted", data: L.submitDiagnosis(c.db, actorOf(c), c.body) }));
on("GET", "/diagnoses/:id", {}, ({ db, actor, params }) => {
  const d = db.diagnoses.find((x) => x.id === params.id);
  if (!d) throw new MockError(404, "Diagnosis not found.");
  L.visibleBooking(db, actor!, d.bookingId);
  return { message: "Diagnosis fetched", data: d };
});
on("PATCH", "/diagnoses/:id/respond", { roles: ["CUSTOMER"] }, (c) => ({ message: "Response saved", data: L.respondToDiagnosis(c.db, actorOf(c), c.params.id, c.body) }));

/* ─────────── Repairs ─────────── */
on("POST", "/repairs/start", { roles: ["TECHNICIAN"] }, (c) => ({ status: 201, message: "Repair started", data: L.startRepair(c.db, actorOf(c), c.body) }));
on("GET", "/repairs/:id", {}, ({ db, actor, params }) => {
  const r = db.repairs.find((x) => x.id === params.id);
  if (!r) throw new MockError(404, "Repair not found.");
  L.visibleBooking(db, actor!, r.bookingId);
  return { message: "Repair fetched", data: { ...r, updates: db.repairUpdates.filter((u) => u.repairId === r.id) } };
});
on("POST", "/repairs/:id/progress", { roles: ["TECHNICIAN"] }, (c) => ({ status: 201, message: "Progress added", data: L.addRepairProgress(c.db, actorOf(c), c.params.id, c.body) }));
on("PATCH", "/repairs/:id/complete", { roles: ["TECHNICIAN"] }, (c) => ({ message: "Repair completed and invoice generated", data: L.completeRepair(c.db, actorOf(c), c.params.id, c.body) }));

/* ─────────── Invoices ─────────── */
on("GET", "/invoices", {}, ({ db, actor, query }) => {
  let list = db.invoices.filter((i) => L.canSeeInvoice(db, actor!, i.bookingId));
  if (query.paymentStatus) list = list.filter((i) => i.paymentStatus === query.paymentStatus);
  list = list.slice().sort(byDate("createdAt", "desc"));
  const page = paginate(list.map((i) => ({ ...i, booking: bookingSummary(db, i.bookingId) })), query);
  return { message: "Invoices fetched", ...page };
});
on("GET", "/invoices/:id", {}, ({ db, actor, params }) => {
  const i = db.invoices.find((x) => x.id === params.id);
  if (!i || !L.canSeeInvoice(db, actor!, i.bookingId)) throw new MockError(404, "Invoice not found.");
  return { message: "Invoice fetched", data: { ...i, booking: bookingSummary(db, i.bookingId) } };
});
on("PATCH", "/invoices/:id/payment", { roles: ["ADMIN", "STAFF"] }, (c) => {
  const i = L.recordPayment(c.db, actorOf(c), c.params.id, c.body);
  return { message: "Payment recorded", data: { ...i, booking: bookingSummary(c.db, i.bookingId) } };
});

/* ─────────── Deliveries ─────────── */
on("POST", "/deliveries", { roles: ["ADMIN"] }, (c) => ({ status: 201, message: "Delivery assigned", data: L.assignDelivery(c.db, actorOf(c), c.body) }));
on("GET", "/deliveries", { roles: ["ADMIN", "STAFF"] }, ({ db, actor, query }) => {
  let list = db.deliveries.filter((d) => actor!.role === "ADMIN" || d.staffId === actor!.id);
  if (query.status) list = list.filter((d) => d.status === query.status);
  list = list.slice().sort(byDate("assignedAt", "desc"));
  const page = paginate(list.map((d) => ({ ...d, staff: person(db, d.staffId), booking: bookingSummary(db, d.bookingId) })), query);
  return { message: "Deliveries fetched", ...page };
});
on("PATCH", "/deliveries/:id/status", { roles: ["STAFF"] }, (c) => ({ message: "Delivery updated", data: L.setDeliveryStatus(c.db, actorOf(c), c.params.id, c.body) }));
on("PATCH", "/deliveries/:id/confirm", { roles: ["STAFF"] }, (c) => ({ message: "Delivery confirmed", data: L.confirmDelivery(c.db, actorOf(c), c.params.id, c.body) }));

/* ─────────── Reviews ─────────── */
on("GET", "/reviews/public", { auth: false }, ({ db, query }) => {
  const list = db.reviews
    .filter((r) => r.status === "APPROVED")
    .sort(byDate("createdAt", "desc"))
    .map((r) => ({ ...r, customer: person(db, r.customerId, []), booking: bookingSummary(db, r.bookingId) }));
  const page = paginate(list, query);
  return { message: "Reviews fetched", ...page };
});
on("POST", "/reviews", { roles: ["CUSTOMER"] }, (c) => ({
  status: 201,
  message: "Review submitted. It will be visible after approval.",
  data: L.createReview(c.db, actorOf(c), c.body),
}));
on("GET", "/reviews", { roles: ["ADMIN"] }, ({ db, query }) => {
  let list = db.reviews.slice();
  if (query.status) list = list.filter((r) => r.status === query.status);
  if (query.rating) list = list.filter((r) => r.rating === Number(query.rating));
  list.sort(byDate("createdAt", "desc"));
  const page = paginate(list.map((r) => ({ ...r, customer: person(db, r.customerId, ["email"]), booking: bookingSummary(db, r.bookingId) })), query);
  return { message: "Reviews fetched", ...page };
});
on("PATCH", "/reviews/:id/moderate", { roles: ["ADMIN"] }, (c) => ({ message: "Review moderated", data: L.moderateReview(c.db, actorOf(c), c.params.id, c.body) }));

/* ─────────── Dispatcher ─────────── */
export function dispatch(
  db: MockDb,
  method: string,
  path: string,
  query: Q,
  body: Record<string, unknown>,
  authHeader: string | undefined,
): { status: number; body: unknown } {
  const candidates = routes.filter((r) => r.pattern.test(path));
  const route = candidates.find((r) => r.method === method);
  if (!route) return { status: 404, body: { success: false, message: `Route not found:${method} /api/v1${path}` } };

  try {
    let actor: Actor | null = null;
    if (route.auth) {
      if (!authHeader?.startsWith("Bearer ")) throw new MockError(401, "Authentication required. Send 'Authorization: Bearer <token>'.");
      const id = authHeader.slice(7).replace(/^mock\./, "");
      const user = db.users.find((u) => u.id === id);
      if (!user || !user.isActive) throw new MockError(401, "User not found or account is deactivated.");
      actor = { id: user.id, role: user.role };
      if (route.roles && !route.roles.includes(user.role)) {
        throw new MockError(403, `Access denied. Allowed roles: ${route.roles.join(", ")}.`);
      }
    }
    const m = path.match(route.pattern)!;
    const params = Object.fromEntries(route.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
    const result = route.handler({ db, actor, params, query, body });
    if (method !== "GET") saveDb();
    return {
      status: result.status ?? 200,
      body: { success: true, message: result.message, data: result.data, ...(result.meta ? { meta: result.meta } : {}) },
    };
  } catch (e) {
    if (e instanceof MockError) {
      return { status: e.status, body: { success: false, message: e.message, ...(e.details ? { details: e.details } : {}) } };
    }
    console.error(e);
    return { status: 500, body: { success: false, message: "Something went wrong on the server." } };
  }
}
