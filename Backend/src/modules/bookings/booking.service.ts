// src/modules/bookings/booking.service.ts
import { prisma } from "../../configs/prisma.client.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/AppError.utils.js";
import { makeTrackingCode } from "../../utils/codes.utils.js";
import { buildMeta, getPagination } from "../../utils/pagination.utils.js";
import { bookingAccessFilter, type CurrentUser } from "./booking.access.js";
import { moveBookingStatus } from "./booking.workflow.js";
import type {
  CancelBookingInput,
  CreateBookingInput,
  ListBookingsQuery,
} from "./booking.validation.js";

const personSelect = { select: { id: true, name: true, phone: true } } as const;

export async function createBooking(customerId: string, input: CreateBookingInput) {
  const category = await prisma.deviceCategory.findUnique({ where: { id: input.categoryId } });
  if (!category) throw new AppError(404, "Device category not found.");

  const { imageUrls, ...data } = input;

  // Nested write: booking + images + first history row are created together.
  return prisma.booking.create({
    data: {
      ...data,
      trackingCode: makeTrackingCode(),
      customerId,
      images: imageUrls?.length ? { create: imageUrls.map((url) => ({ url })) } : undefined,
      history: { create: { toStatus: "PENDING", changedById: customerId, note: "Booking created" } },
    },
    include: { category: true, images: true },
  });
}

export async function listBookings(user: CurrentUser, query: ListBookingsQuery) {
  const where: Prisma.BookingWhereInput = {
    AND: [
      bookingAccessFilter(user),
      query.status ? { status: query.status } : {},
      query.categoryId ? { categoryId: query.categoryId } : {},
      query.fromDate || query.toDate
        ? { createdAt: { gte: query.fromDate, lte: query.toDate } }
        : {},
      query.search
        ? {
            OR: [
              { trackingCode: { contains: query.search, mode: "insensitive" } },
              { brand: { contains: query.search, mode: "insensitive" } },
              { model: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {},
    ],
  };

  const { skip, take } = getPagination(query.page, query.limit);
  const [bookings, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where,
      skip,
      take,
      orderBy: { [query.sortBy]: query.sortOrder },
      include: { category: true, customer: personSelect, technician: personSelect },
    }),
    prisma.booking.count({ where }),
  ]);

  return { bookings, meta: buildMeta(query.page, query.limit, total) };
}

export async function getBookingById(user: CurrentUser, id: string) {
  // findFirst with the access filter: a customer asking for someone else's booking gets 404,
  // so they cannot even learn that the booking exists.
  const booking = await prisma.booking.findFirst({
    where: { id, ...bookingAccessFilter(user) },
    include: {
      category: true,
      images: true,
      customer: personSelect,
      technician: personSelect,
      pickup: { include: { staff: personSelect } },
      diagnosis: true,
      repair: { include: { updates: { orderBy: { createdAt: "asc" } } } },
      invoice: true,
      delivery: { include: { staff: personSelect } },
      review: true,
      history: { orderBy: { createdAt: "asc" }, include: { changedBy: personSelect } },
    },
  });
  if (!booking) throw new AppError(404, "Booking not found.");
  return booking;
}

export async function cancelBooking(user: CurrentUser, id: string, input: CancelBookingInput) {
  const booking = await prisma.booking.findFirst({ where: { id, ...bookingAccessFilter(user) } });
  if (!booking) throw new AppError(404, "Booking not found.");

  // Only before the device is collected.
  await prisma.$transaction(async (tx) => {
    await moveBookingStatus(tx, {
      booking,
      allowedFrom: ["PENDING", "PICKUP_ASSIGNED"],
      to: "CANCELLED",
      changedById: user.id,
      note: input.reason,
      extraData: { cancelReason: input.reason },
    });
  });

  return prisma.booking.findUnique({ where: { id } });
}