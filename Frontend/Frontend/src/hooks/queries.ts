import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api/client";
import {
  bookingsApi,
  categoriesApi,
  usersApi,
  type BookingQuery,
} from "@/lib/api/services";

export const qk = {
  bookings: (q?: unknown) => ["bookings", q] as const,
  booking: (id: string) => ["booking", id] as const,
  categories: ["categories"] as const,
  users: (q?: unknown) => ["users", q] as const,
  pickups: (q?: unknown) => ["pickups", q] as const,
  deliveries: (q?: unknown) => ["deliveries", q] as const,
  invoices: (q?: unknown) => ["invoices", q] as const,
  reviews: (q?: unknown) => ["reviews", q] as const,
  publicReviews: ["reviews", "public"] as const,
};

export function useBookings(q: BookingQuery) {
  return useQuery({ queryKey: qk.bookings(q), queryFn: () => bookingsApi.list(q), placeholderData: keepPreviousData });
}

export function useBooking(id: string) {
  return useQuery({ queryKey: qk.booking(id), queryFn: () => bookingsApi.get(id) });
}

export function useCategories() {
  return useQuery({ queryKey: qk.categories, queryFn: categoriesApi.list, staleTime: 5 * 60_000 });
}

/** Active users of one role, for the "assign" dropdowns. */
export function usePeople(role: "STAFF" | "TECHNICIAN", enabled = true) {
  return useQuery({
    queryKey: qk.users({ role, isActive: true, limit: 100 }),
    queryFn: () => usersApi.list({ role, isActive: true, limit: 100 }),
    select: (r) => r.items,
    enabled,
    staleTime: 60_000,
  });
}

/**
 * A mutation that shows a toast and refreshes everything booking-related on success.
 * Every workflow action (assign, collect, diagnose, approve…) goes through this.
 */
export function useAction<TVars, TResult>(fn: (v: TVars) => Promise<TResult>, success: string | ((r: TResult) => string)) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      toast.success(typeof success === "function" ? success(r) : success);
      ["bookings", "booking", "pickups", "deliveries", "invoices", "reviews", "users", "categories", "counts"].forEach((k) =>
        qc.invalidateQueries({ queryKey: [k] }),
      );
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
}
