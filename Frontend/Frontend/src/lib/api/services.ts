// Every backend endpoint from the handbook (Chapter 7), one typed function each.
// Screens only call these functions, never axios directly.
import { http, normaliseMeta } from "./client";
import type {
  ApiSuccess,
  Booking,
  BookingDetail,
  BookingStatus,
  Category,
  Delivery,
  DeliveryStatus,
  Diagnosis,
  Invoice,
  Paged,
  PaymentMethod,
  PaymentStatus,
  Pickup,
  PickupStatus,
  Repair,
  RepairUpdate,
  Review,
  ReviewStatus,
  Role,
  User,
} from "./types";

type Query = Record<string, string | number | boolean | undefined | null>;

function clean(q?: Query) {
  if (!q) return undefined;
  return Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined && v !== null && v !== ""));
}

async function get<T>(url: string, params?: Query) {
  const res = await http.get<ApiSuccess<T>>(url, { params: clean(params) });
  return res.data.data;
}
async function getPaged<T>(url: string, params?: Query): Promise<Paged<T>> {
  const res = await http.get<ApiSuccess<T[]>>(url, { params: clean(params) });
  return { items: res.data.data, meta: normaliseMeta(res.data.meta) };
}
async function post<T>(url: string, body?: unknown) {
  const res = await http.post<ApiSuccess<T>>(url, body ?? {});
  return res.data.data;
}
async function patch<T>(url: string, body?: unknown) {
  const res = await http.patch<ApiSuccess<T>>(url, body ?? {});
  return res.data.data;
}

/* ── Auth ── */
export const authApi = {
  register: (body: { name: string; email: string; password: string; phone?: string; address?: string }) =>
    post<{ user: User; token: string }>("/auth/register", body),
  login: (body: { email: string; password: string }) => post<{ user: User; token: string }>("/auth/login", body),
  me: () => get<User>("/auth/me"),
  updateMe: (body: { name?: string; phone?: string; address?: string }) => patch<User>("/auth/me", body),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    patch<null>("/auth/change-password", body),
};

/* ── Users (admin) ── */
export const usersApi = {
  list: (q?: { search?: string; role?: Role; isActive?: boolean; page?: number; limit?: number }) =>
    getPaged<User>("/users", q),
  create: (body: { name: string; email: string; password: string; role: Exclude<Role, "CUSTOMER">; phone?: string; address?: string }) =>
    post<User>("/users", body),
  get: (id: string) => get<User>(`/users/${id}`),
  update: (id: string, body: Partial<Pick<User, "name" | "phone" | "address" | "role" | "isActive">>) =>
    patch<User>(`/users/${id}`, body),
};

/* ── Categories ── */
export const categoriesApi = {
  list: () => get<Category[]>("/categories"),
  create: (body: { name: string; description?: string }) => post<Category>("/categories", body),
};

/* ── Bookings ── */
export interface BookingQuery {
  search?: string;
  status?: BookingStatus;
  categoryId?: string;
  fromDate?: string;
  toDate?: string;
  sortBy?: "createdAt" | "preferredPickupDate" | "status";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}
export const bookingsApi = {
  create: (body: {
    categoryId: string;
    brand: string;
    model: string;
    problemDescription: string;
    pickupAddress: string;
    preferredPickupDate: string;
    imageUrls?: string[];
  }) => post<Booking>("/bookings", body),
  list: (q?: BookingQuery) => getPaged<Booking>("/bookings", q as Query),
  get: (id: string) => get<BookingDetail>(`/bookings/${id}`),
  cancel: (id: string, reason: string) => patch<Booking>(`/bookings/${id}/cancel`, { reason }),
  assignTechnician: (id: string, technicianId: string) =>
    patch<Booking>(`/bookings/${id}/assign-technician`, { technicianId }),
};

/* ── Pickups ── */
export const pickupsApi = {
  assign: (body: { bookingId: string; staffId: string; note?: string }) => post<Pickup>("/pickups", body),
  list: (q?: { status?: PickupStatus; page?: number; limit?: number }) => getPaged<Pickup>("/pickups", q),
  setStatus: (id: string, body: { status: "ON_THE_WAY" | "FAILED"; note?: string }) =>
    patch<Pickup>(`/pickups/${id}/status`, body),
  collect: (id: string, note?: string) => patch<Pickup>(`/pickups/${id}/collect`, { note }),
};

/* ── Diagnoses ── */
export const diagnosesApi = {
  submit: (body: {
    bookingId: string;
    findings: string;
    repairDescription: string;
    estimatedCost: number;
    estimatedDurationDays: number;
  }) => post<Diagnosis>("/diagnoses", body),
  get: (id: string) => get<Diagnosis>(`/diagnoses/${id}`),
  respond: (id: string, body: { decision: "APPROVE" | "REJECT"; note?: string }) =>
    patch<Diagnosis>(`/diagnoses/${id}/respond`, body),
};

/* ── Repairs ── */
export const repairsApi = {
  start: (bookingId: string) => post<Repair>("/repairs/start", { bookingId }),
  get: (id: string) => get<Repair>(`/repairs/${id}`),
  addProgress: (id: string, note: string) => post<RepairUpdate>(`/repairs/${id}/progress`, { note }),
  complete: (id: string, note?: string) => patch<{ repair: Repair; invoice: Invoice }>(`/repairs/${id}/complete`, { note }),
};

/* ── Invoices ── */
export const invoicesApi = {
  list: (q?: { paymentStatus?: PaymentStatus; page?: number; limit?: number }) => getPaged<Invoice>("/invoices", q),
  get: (id: string) => get<Invoice>(`/invoices/${id}`),
  recordPayment: (id: string, paymentMethod: PaymentMethod) =>
    patch<Invoice>(`/invoices/${id}/payment`, { paymentMethod }),
};

/* ── Deliveries ── */
export const deliveriesApi = {
  assign: (body: { bookingId: string; staffId: string; note?: string }) => post<Delivery>("/deliveries", body),
  list: (q?: { status?: DeliveryStatus; page?: number; limit?: number }) => getPaged<Delivery>("/deliveries", q),
  setStatus: (id: string, body: { status: "OUT_FOR_DELIVERY" | "FAILED"; note?: string }) =>
    patch<Delivery>(`/deliveries/${id}/status`, body),
  confirm: (id: string, note?: string) => patch<Delivery>(`/deliveries/${id}/confirm`, { note }),
};

/* ── Reviews ── */
export const reviewsApi = {
  create: (body: { bookingId: string; rating: number; comment?: string }) => post<Review>("/reviews", body),
  list: (q?: { status?: ReviewStatus; rating?: number; page?: number; limit?: number }) => getPaged<Review>("/reviews", q),
  moderate: (id: string, body: { status: "APPROVED" | "HIDDEN"; moderationNote?: string }) =>
    patch<Review>(`/reviews/${id}/moderate`, body),
  listPublic: (q?: { page?: number; limit?: number }) => getPaged<Review>("/reviews/public", q),
};
