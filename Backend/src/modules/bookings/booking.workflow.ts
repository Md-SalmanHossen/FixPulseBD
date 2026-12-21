
import type { Prisma } from "../../generated/prisma/client.js";
import type { BookingStatus } from "../../generated/prisma/enums.js";
import { AppError } from "../../utils/AppError.utils.js";

interface MoveStatusInput {
  booking: { id: string; status: BookingStatus };
  allowedFrom: BookingStatus[];
  to: BookingStatus;
  changedById: string;
  note?: string;
  extraData?: Prisma.BookingUncheckedUpdateManyInput;
}

export async function moveBookingStatus(tx: Prisma.TransactionClient, input: MoveStatusInput) {
  const { booking, allowedFrom, to, changedById, note, extraData } = input;

  if (!allowedFrom.includes(booking.status)) {
    throw new AppError(
      409,
      `Action not allowed: booking is ${booking.status}. Expected: ${allowedFrom.join(" or ")}.`,
    );
  }

  const result = await tx.booking.updateMany({
    where: { id: booking.id, status: booking.status },
    data: { status: to, ...extraData },
  });
  if (result.count === 0) {
    throw new AppError(409, "Booking was changed by another request. Please try again.");
  }

  await tx.bookingStatusHistory.create({
    data: { bookingId: booking.id, fromStatus: booking.status, toStatus: to, changedById, note },
  });
}