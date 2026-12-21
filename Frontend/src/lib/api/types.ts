// Types mirror Backend/prisma/schema.prisma and the handbook's API reference (Chapter 7).
// Money fields (Decimal in Postgres) arrive as strings, e.g. "4500".

export type Role = "ADMIN" | "CUSTOMER" | "TECHNICIAN" | "STAFF";

export type BookingStatus =
  | "PENDING"
  | "PICKUP_ASSIGNED"
  | "DEVICE_COLLECTED"
  | "DIAGNOSING"
  | "AWAITING_APPROVAL"
  | "APPROVED"
  | "ESTIMATE_REJECTED"
  | "REPAIRING"
  | "REPAIRED"
  | "DELIVERY_ASSIGNED"
  | "COMPLETED"
  | "CANCELLED";

export type PickupStatus = "ASSIGNED" | "ON_THE_WAY" | "COLLECTED" | "FAILED";
export type DiagnosisStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
export type RepairStatus = "IN_PROGRESS" | "COMPLETED";
export type PaymentStatus = "UNPAID" | "PAID";
export type PaymentMethod = "CASH" | "CARD" | "BANK_TRANSFER" | "MOBILE_BANKING";
export type DeliveryStatus = "ASSIGNED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "FAILED";
export type ReviewStatus = "PENDING" | "APPROVED" | "HIDDEN";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PersonRef {
  id: string;
  name: string;
  phone?: string | null;
  email?: string;
  role?: Role;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface BookingImage {
  id: string;
  bookingId: string;
  url: string;
  createdAt: string;
}

export interface StatusHistory {
  id: string;
  bookingId: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  changedById: string;
  note: string | null;
  createdAt: string;
  changedBy?: PersonRef;
}

export interface Pickup {
  id: string;
  bookingId: string;
  staffId: string;
  status: PickupStatus;
  note: string | null;
  assignedAt: string;
  collectedAt: string | null;
  updatedAt: string;
  staff?: PersonRef;
  booking?: BookingSummary;
}

export interface Diagnosis {
  id: string;
  bookingId: string;
  technicianId: string;
  findings: string;
  repairDescription: string;
  estimatedCost: string;
  estimatedDurationDays: number;
  status: DiagnosisStatus;
  customerNote: string | null;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
  technician?: PersonRef;
}

export interface RepairUpdate {
  id: string;
  repairId: string;
  note: string;
  createdAt: string;
}

export interface Repair {
  id: string;
  bookingId: string;
  diagnosisId: string;
  technicianId: string;
  status: RepairStatus;
  startedAt: string;
  completedAt: string | null;
  updates?: RepairUpdate[];
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  bookingId: string;
  amount: string;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  booking?: BookingSummary;
}

export interface Delivery {
  id: string;
  bookingId: string;
  staffId: string;
  status: DeliveryStatus;
  note: string | null;
  assignedAt: string;
  deliveredAt: string | null;
  updatedAt: string;
  staff?: PersonRef;
  booking?: BookingSummary;
}

export interface Review {
  id: string;
  bookingId: string;
  customerId: string;
  rating: number;
  comment: string | null;
  status: ReviewStatus;
  moderatedById: string | null;
  moderationNote: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: PersonRef;
  booking?: BookingSummary;
}

/** The shape returned by GET /bookings (list). */
export interface Booking {
  id: string;
  trackingCode: string;
  customerId: string;
  categoryId: string;
  technicianId: string | null;
  brand: string;
  model: string;
  problemDescription: string;
  pickupAddress: string;
  preferredPickupDate: string;
  status: BookingStatus;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  category?: Category;
  customer?: PersonRef;
  technician?: PersonRef | null;
  images?: BookingImage[];
}

/** A small booking object nested inside pickups, invoices, deliveries and reviews. */
export interface BookingSummary {
  id: string;
  trackingCode: string;
  brand: string;
  model: string;
  status: BookingStatus;
  pickupAddress?: string;
  preferredPickupDate?: string;
  customer?: PersonRef;
  category?: Category;
}

/** The shape returned by GET /bookings/:id. */
export interface BookingDetail extends Booking {
  pickup: Pickup | null;
  diagnosis: Diagnosis | null;
  repair: Repair | null;
  invoice: Invoice | null;
  delivery: Delivery | null;
  review: Review | null;
  history: StatusHistory[];
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: PageMeta;
}

export interface ApiFailure {
  success: false;
  message: string;
  details?: { field: string; message: string }[];
}

export interface Paged<T> {
  items: T[];
  meta: PageMeta;
}
