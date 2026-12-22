// src/modules/pickups/pickup.service.ts
import { prisma } from "../../configs/prisma.client.js";
import type { Prisma } from "../../generated/prisma/client.js";
import type { PickupStatus } from "../../generated/prisma/enums.js";
import { AppError } from "../../utils/AppError.utils.js";
import { buildMeta, getPagination } from "../../utils/pagination.utils.js";
import type { CurrentUser } from "../bookings/booking.access.js";
import { moveBookingStatus } from "../bookings/booking.workflow.js";
import type {
  AssignPickupInput,
  CollectDeviceInput,
  ListPickupsQuery,
  UpdatePickupStatusInput,
} from "./pickup.validation.js";

// Which pickup status can go to which (a small state machine of its own).
const allowedPickupMoves: Record<PickupStatus, PickupStatus[]> = {
  ASSIGNED: ["ON_THE_WAY", "FAILED", "COLLECTED"],
  ON_THE_WAY: ["FAILED", "COLLECTED"],
  FAILED: ["ON_THE_WAY"], // staff can try again
  COLLECTED: [],
};

async function ensureActiveStaff(staffId: string) {
  const staff = await prisma.user.findUnique({ where: { id: staffId } });
  if (!staff || staff.role !== "STAFF" || !staff.isActive) {
    throw new AppError(400, "staffId must belong to an active STAFF user.");
  }
  return staff;
}

export async function assignPickup(adminId: string, input: AssignPickupInput) {
  const booking = await prisma.booking.findUnique({ where: { id: input.bookingId } });
  if (!booking) throw new AppError(404, "Booking not found.");
  const staff = await ensureActiveStaff(input.staffId);

  // Booking status + new pickup row are saved together, or not at all.
  return prisma.$transaction(async (tx) => {
    await moveBookingStatus(tx, {
      booking,
      allowedFrom: ["PENDING"],
      to: "PICKUP_ASSIGNED",
      changedById: adminId,
      note: `Pickup assigned to ${staff.name}`,
    });
    return tx.pickup.create({
      data: { bookingId: booking.id, staffId: staff.id, note: input.note },
    });
  });
}

export async function listPickups(user: CurrentUser, query: ListPickupsQuery) {
  const where: Prisma.PickupWhereInput = {
    ...(user.role === "STAFF" ? { staffId: user.id } : {}), // staff see only their own
    ...(query.status ? { status: query.status } : {}),
  };

  const { skip, take } = getPagination(query.page, query.limit);
  const [pickups, total] = await prisma.$transaction([
    prisma.pickup.findMany({
      where,
      skip,
      take,
      orderBy: { assignedAt: "desc" },
      include: {
        booking: {
          select: {
            id: true, trackingCode: true, brand: true, model: true, pickupAddress: true,
            preferredPickupDate: true, status: true,
            customer: { select: { name: true, phone: true } },
          },
        },
        staff: { select: { id: true, name: true, phone: true } },
      },
    }),
    prisma.pickup.count({ where }),
  ]);
  return { pickups, meta: buildMeta(query.page, query.limit, total) };
}

async function getOwnPickup(user: CurrentUser, pickupId: string) {
  const pickup = await prisma.pickup.findUnique({ where: { id: pickupId }, include: { booking: true } });
  if (!pickup || (user.role === "STAFF" && pickup.staffId !== user.id)) {
    throw new AppError(404, "Pickup not found.");
  }
  return pickup;
}

function checkMove(from: PickupStatus, to: PickupStatus) {
  if (!allowedPickupMoves[from].includes(to)) {
    throw new AppError(409, `Pickup cannot move from ${from} to ${to}.`);
  }
}

export async function updatePickupStatus(
  user: CurrentUser,
  pickupId: string,
  input: UpdatePickupStatusInput,
) {
  const pickup = await getOwnPickup(user, pickupId);
  if (pickup.booking.status === "CANCELLED") throw new AppError(409, "Booking was cancelled.");
  checkMove(pickup.status, input.status);
  return prisma.pickup.update({
    where: { id: pickup.id },
    data: { status: input.status, note: input.note ?? pickup.note },
  });
}

export async function collectDevice(user: CurrentUser, pickupId: string, input: CollectDeviceInput) {
  const pickup = await getOwnPickup(user, pickupId);
  checkMove(pickup.status, "COLLECTED");

  // Booking DEVICE_COLLECTED and pickup COLLECTED happen together.
  return prisma.$transaction(async (tx) => {
    await moveBookingStatus(tx, {
      booking: pickup.booking,
      allowedFrom: ["PICKUP_ASSIGNED"],
      to: "DEVICE_COLLECTED",
      changedById: user.id,
      note: input.note ?? "Device collected from customer",
    });
    return tx.pickup.update({
      where: { id: pickup.id },
      data: { status: "COLLECTED", collectedAt: new Date(), note: input.note ?? pickup.note },
    });
  });
}