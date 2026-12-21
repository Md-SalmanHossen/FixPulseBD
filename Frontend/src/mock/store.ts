// In-browser stand-in for the PostgreSQL database. Same tables and columns as schema.prisma.
import type {
  BookingImage,
  BookingStatus,
  Category,
  Delivery,
  Diagnosis,
  Invoice,
  Pickup,
  Repair,
  RepairUpdate,
  Review,
  StatusHistory,
  User,
} from "@/lib/api/types";

export type UserRow = User & { password: string };
export type BookingRow = {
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
};

export interface MockDb {
  version: number;
  users: UserRow[];
  categories: Category[];
  bookings: BookingRow[];
  images: BookingImage[];
  history: Omit<StatusHistory, "changedBy">[];
  pickups: Omit<Pickup, "staff" | "booking">[];
  diagnoses: Omit<Diagnosis, "technician">[];
  repairs: Omit<Repair, "updates">[];
  repairUpdates: RepairUpdate[];
  invoices: Omit<Invoice, "booking">[];
  deliveries: Omit<Delivery, "staff" | "booking">[];
  reviews: Omit<Review, "customer" | "booking">[];
}

export const DB_VERSION = 3;
const KEY = "fixpulse.mockdb";

export function emptyDb(): MockDb {
  return {
    version: DB_VERSION,
    users: [],
    categories: [],
    bookings: [],
    images: [],
    history: [],
    pickups: [],
    diagnoses: [],
    repairs: [],
    repairUpdates: [],
    invoices: [],
    deliveries: [],
    reviews: [],
  };
}

let memory: MockDb | null = null;

export function loadDb(): MockDb | null {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDb;
      if (parsed.version === DB_VERSION) {
        memory = parsed;
        return memory;
      }
    }
  } catch {
    /* storage unavailable or corrupt: start fresh */
  }
  return null;
}

export function setDb(db: MockDb) {
  memory = db;
  saveDb();
}

export function saveDb() {
  if (!memory) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    /* keep working in memory only */
  }
}

export function clearDb() {
  memory = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/* ── A controllable clock so seed data can be placed in the past ── */
let clockOverride: number | null = null;
export const clock = {
  now: () => new Date(clockOverride ?? Date.now()),
  set: (ms: number | null) => {
    clockOverride = ms;
  },
};

export function uuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function stamp(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}
function hex4() {
  return Math.floor(Math.random() * 0xffff)
    .toString(16)
    .toUpperCase()
    .padStart(4, "0");
}
export const codes = {
  tracking: () => `FPB-${stamp(clock.now())}-${hex4()}`,
  invoice: () => `INV-${stamp(clock.now())}-${hex4()}`,
};
